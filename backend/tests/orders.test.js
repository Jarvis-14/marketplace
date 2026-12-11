jest.mock('../src/config/db');
const request = require('supertest');
const db = require('../src/config/db');
const app = require('../src/app');

const validOrder = {
  customerName: 'Asha Raman',
  email: 'asha@example.com',
  phone: '9876543210',
  deliveryAddress: '12 Lake View Road, Puducherry 605001',
  items: [{ productId: 1, quantity: 2 }, { productId: 3, quantity: 1 }],
};

// A fake database connection. It answers by looking at the SQL text, and records every
// statement so tests can assert what happened (e.g. "ROLLBACK was sent").
function makeFakeClient({ stock = { 1: 50, 3: 100 } } = {}) {
  const prices = { 1: '1499.00', 3: '699.00' };
  const client = {
    release: jest.fn(),
    query: jest.fn(async (sql) => {
      if (sql.includes('FROM products')) {
        return {
          rows: Object.keys(stock).map((id) => ({
            id: Number(id), name: `Product ${id}`, price: prices[id], stock_quantity: stock[id],
          })),
        };
      }
      if (sql.includes('INSERT INTO orders')) {
        return { rows: [{ id: 7, order_status: 'PLACED', created_at: new Date('2026-01-01') }] };
      }
      return { rows: [] }; // BEGIN, COMMIT, ROLLBACK, INSERT items, UPDATE stock
    }),
  };
  return client;
}
const statements = (client) => client.query.mock.calls.map(([sql]) => sql.trim().split(/\s+/)[0]);

beforeEach(() => jest.resetAllMocks());

describe('POST /api/orders - validation', () => {
  it.each([
    ['missing name', { ...validOrder, customerName: '' }],
    ['bad email', { ...validOrder, email: 'not-an-email' }],
    ['bad phone', { ...validOrder, phone: '12345' }],
    ['short address', { ...validOrder, deliveryAddress: 'short' }],
    ['empty items', { ...validOrder, items: [] }],
    ['zero quantity', { ...validOrder, items: [{ productId: 1, quantity: 0 }] }],
    ['fractional quantity', { ...validOrder, items: [{ productId: 1, quantity: 1.5 }] }],
    ['quantity over the limit', { ...validOrder, items: [{ productId: 1, quantity: 11 }] }],
  ])('rejects %s with 400 and never opens a DB connection', async (_label, body) => {
    const res = await request(app).post('/api/orders').send(body);
    expect(res.status).toBe(400);
    expect(res.body.details.length).toBeGreaterThan(0);
    expect(db.getClient).not.toHaveBeenCalled();
  });

  it('rejects malformed JSON with 400', async () => {
    const res = await request(app).post('/api/orders').set('Content-Type', 'application/json').send('{bad json');
    expect(res.status).toBe(400);
  });
});

describe('POST /api/orders - transaction behaviour', () => {
  it('creates an order using DB prices, commits, and reduces stock', async () => {
    const client = makeFakeClient();
    db.getClient.mockResolvedValue(client);

    // The client tries to cheat by sending its own price. It must be ignored.
    const body = { ...validOrder, items: validOrder.items.map((i) => ({ ...i, price: 1 })) };
    const res = await request(app).post('/api/orders').send(body);

    expect(res.status).toBe(201);
    expect(res.body.id).toBe(7);
    expect(res.body.totalAmount).toBe(1499 * 2 + 699); // 3697
    expect(res.body.items).toHaveLength(2);
    expect(statements(client)).toEqual(
      ['BEGIN', 'SELECT', 'INSERT', 'INSERT', 'UPDATE', 'INSERT', 'UPDATE', 'COMMIT']
    );
    expect(client.release).toHaveBeenCalledTimes(1);
  });

  it('returns 409 and rolls back when stock is insufficient', async () => {
    const client = makeFakeClient({ stock: { 1: 1, 3: 100 } }); // only 1 headphone left
    db.getClient.mockResolvedValue(client);

    const res = await request(app).post('/api/orders').send(validOrder); // asks for 2

    expect(res.status).toBe(409);
    expect(res.body.details[0]).toMatch(/only 1 in stock/);
    const sent = statements(client);
    expect(sent).toContain('ROLLBACK');
    expect(sent).not.toContain('COMMIT');
    expect(sent).not.toContain('INSERT'); // nothing was saved
    expect(client.release).toHaveBeenCalledTimes(1);
  });

  it('returns 404 and rolls back when a product does not exist', async () => {
    const client = makeFakeClient({ stock: { 1: 50 } }); // product 3 missing
    db.getClient.mockResolvedValue(client);
    const res = await request(app).post('/api/orders').send(validOrder);
    expect(res.status).toBe(404);
    expect(statements(client)).toContain('ROLLBACK');
  });

  it('rolls back and returns 500 if the database fails mid-order', async () => {
    const client = makeFakeClient();
    const original = client.query.getMockImplementation();
    client.query.mockImplementation(async (sql, params) => {
      if (sql.includes('INSERT INTO order_items')) throw new Error('disk full');
      return original(sql, params);
    });
    db.getClient.mockResolvedValue(client);

    const res = await request(app).post('/api/orders').send(validOrder);

    expect(res.status).toBe(500);
    expect(res.body.error).not.toMatch(/disk full/); // internals are not leaked
    expect(statements(client)).toContain('ROLLBACK');
    expect(client.release).toHaveBeenCalledTimes(1);
  });
});

describe('GET /api/orders/:id', () => {
  it('returns the order with its items', async () => {
    db.query
      .mockResolvedValueOnce({
        rows: [{
          id: 7, customer_name: 'Asha Raman', email: 'asha@example.com', phone: '9876543210',
          delivery_address: 'addr', total_amount: '3697.00', order_status: 'PLACED', created_at: new Date(),
        }],
      })
      .mockResolvedValueOnce({
        rows: [{ product_id: 1, name: 'Wireless Headphones', quantity: 2, unit_price: '1499.00', subtotal: '2998.00' }],
      });
    const res = await request(app).get('/api/orders/7');
    expect(res.status).toBe(200);
    expect(res.body.totalAmount).toBe(3697);
    expect(res.body.items[0].subtotal).toBe(2998);
  });

  it('returns 404 for an unknown order', async () => {
    db.query.mockResolvedValue({ rows: [] });
    const res = await request(app).get('/api/orders/999');
    expect(res.status).toBe(404);
  });

  it('returns 400 for an invalid id', async () => {
    const res = await request(app).get('/api/orders/abc');
    expect(res.status).toBe(400);
  });
});
