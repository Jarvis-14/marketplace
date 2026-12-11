const db = require('../config/db');
const AppError = require('../errors/AppError');

// ---------- Create an order ----------
// All-or-nothing: either the order, its items AND the stock reduction are saved,
// or nothing is. That is what a database TRANSACTION gives us.
async function createOrder({ customerName, email, phone, deliveryAddress, items }) {
  // If the same product appears twice, merge into one line so stock checks are correct.
  const quantityByProduct = new Map();
  for (const { productId, quantity } of items) {
    quantityByProduct.set(productId, (quantityByProduct.get(productId) || 0) + quantity);
  }
  const productIds = [...quantityByProduct.keys()];

  // We need ONE connection for the whole transaction (see config/db.js).
  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    // FOR UPDATE locks these product rows until we finish. WHY: if two customers buy the
    // last item at the same instant, the second waits, then sees stock = 0 and is refused,
    // instead of both succeeding and stock going negative. ORDER BY id keeps the lock
    // order identical for everyone, which prevents deadlocks.
    const { rows: products } = await client.query(
      'SELECT id, name, price, stock_quantity FROM products WHERE id = ANY($1::int[]) ORDER BY id FOR UPDATE',
      [productIds]
    );

    // Every requested product must exist.
    const missing = productIds.filter((id) => !products.some((p) => p.id === id));
    if (missing.length > 0) {
      throw new AppError(404, `Product(s) not found: ${missing.join(', ')}`);
    }

    // Build lines using PRICES FROM THE DATABASE. We never trust a price sent by the browser.
    const lines = [];
    const stockProblems = [];
    for (const product of products) {
      const quantity = quantityByProduct.get(product.id);
      if (quantity > product.stock_quantity) {
        stockProblems.push(`${product.name}: only ${product.stock_quantity} in stock, you asked for ${quantity}`);
        continue;
      }
      const unitPrice = Number(product.price);
      lines.push({
        productId: product.id,
        name: product.name,
        quantity,
        unitPrice,
        subtotal: Math.round(unitPrice * quantity * 100) / 100,
      });
    }
    if (stockProblems.length > 0) {
      throw new AppError(409, 'Some items are out of stock', stockProblems);
    }

    const totalAmount = lines.reduce((sum, line) => sum + line.subtotal, 0);

    const { rows: orderRows } = await client.query(
      `INSERT INTO orders (customer_name, email, phone, delivery_address, total_amount)
       VALUES ($1, $2, $3, $4, $5) RETURNING id, order_status, created_at`,
      [customerName, email, phone, deliveryAddress, totalAmount]
    );
    const order = orderRows[0];

    for (const line of lines) {
      await client.query(
        `INSERT INTO order_items (order_id, product_id, quantity, unit_price, subtotal)
         VALUES ($1, $2, $3, $4, $5)`,
        [order.id, line.productId, line.quantity, line.unitPrice, line.subtotal]
      );
      await client.query(
        'UPDATE products SET stock_quantity = stock_quantity - $1 WHERE id = $2',
        [line.quantity, line.productId]
      );
    }

    await client.query('COMMIT');

    return {
      id: order.id,
      customerName,
      email,
      phone,
      deliveryAddress,
      totalAmount,
      status: order.order_status,
      createdAt: order.created_at,
      items: lines,
    };
  } catch (err) {
    // Undo everything done since BEGIN, so no half-finished order is ever saved.
    await client.query('ROLLBACK');
    throw err;
  } finally {
    // ALWAYS hand the connection back, even on failure, or the pool runs dry after a few errors.
    client.release();
  }
}

// ---------- Read an order ----------
async function getOrderById(id) {
  const { rows } = await db.query('SELECT * FROM orders WHERE id = $1', [id]);
  if (rows.length === 0) throw new AppError(404, `Order ${id} not found`);
  const order = rows[0];

  const { rows: itemRows } = await db.query(
    `SELECT oi.product_id, p.name, oi.quantity, oi.unit_price, oi.subtotal
       FROM order_items oi
       JOIN products p ON p.id = oi.product_id
      WHERE oi.order_id = $1
      ORDER BY oi.id`,
    [id]
  );

  return {
    id: order.id,
    customerName: order.customer_name,
    email: order.email,
    phone: order.phone,
    deliveryAddress: order.delivery_address,
    totalAmount: Number(order.total_amount),
    status: order.order_status,
    createdAt: order.created_at,
    items: itemRows.map((r) => ({
      productId: r.product_id,
      name: r.name,
      quantity: r.quantity,
      unitPrice: Number(r.unit_price),
      subtotal: Number(r.subtotal),
    })),
  };
}

module.exports = { createOrder, getOrderById };
