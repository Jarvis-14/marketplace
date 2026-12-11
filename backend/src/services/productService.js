// Database logic for products. Controllers never write SQL; services never touch req/res.
// That separation lets us test each layer alone and swap either one later.
const db = require('../config/db');
const AppError = require('../errors/AppError');

// WHY convert: Postgres returns NUMERIC columns as STRINGS ("1499.00") to avoid
// precision loss. We convert to a JS number for the API, and rename snake_case columns
// to the camelCase style JavaScript clients expect.
function toProduct(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    price: Number(row.price),
    imageUrl: row.image_url,
    stockQuantity: row.stock_quantity,
  };
}

async function getAllProducts() {
  const { rows } = await db.query('SELECT * FROM products ORDER BY id');
  return rows.map(toProduct);
}

async function getProductById(id) {
  const { rows } = await db.query('SELECT * FROM products WHERE id = $1', [id]);
  if (rows.length === 0) throw new AppError(404, `Product ${id} not found`);
  return toProduct(rows[0]);
}

module.exports = { getAllProducts, getProductById };
