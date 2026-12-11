// WHY mock the database: these tests must run anywhere (a laptop, GitHub Actions) with no
// PostgreSQL installed, and stay fast. We replace config/db with a fake, and check that
// OUR code (routes, validation, error handling, data shaping) behaves correctly.
jest.mock('../src/config/db');
const request = require('supertest');
const db = require('../src/config/db');
const app = require('../src/app');

const row = {
  id: 1, name: 'Wireless Headphones', description: 'Great sound',
  price: '1499.00', image_url: '/images/headphones.svg', stock_quantity: 50,
};

beforeEach(() => jest.resetAllMocks());

describe('GET /api/products', () => {
  it('returns all products with numeric prices and camelCase fields', async () => {
    db.query.mockResolvedValue({ rows: [row] });
    const res = await request(app).get('/api/products');
    expect(res.status).toBe(200);
    expect(res.body[0]).toEqual({
      id: 1, name: 'Wireless Headphones', description: 'Great sound',
      price: 1499, imageUrl: '/images/headphones.svg', stockQuantity: 50,
    });
  });
});

describe('GET /api/products/:id', () => {
  it('returns one product', async () => {
    db.query.mockResolvedValue({ rows: [row] });
    const res = await request(app).get('/api/products/1');
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Wireless Headphones');
  });

  it('returns 404 when the product does not exist', async () => {
    db.query.mockResolvedValue({ rows: [] });
    const res = await request(app).get('/api/products/99');
    expect(res.status).toBe(404);
  });

  it('returns 400 for a non-numeric id', async () => {
    const res = await request(app).get('/api/products/abc');
    expect(res.status).toBe(400);
    expect(db.query).not.toHaveBeenCalled(); // bad input must not reach the database
  });
});

describe('unknown routes', () => {
  it('returns a JSON 404', async () => {
    const res = await request(app).get('/api/nothing');
    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/not found/i);
  });
});
