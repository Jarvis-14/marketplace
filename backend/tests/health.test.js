jest.mock('../src/config/db');
const request = require('supertest');
const db = require('../src/config/db');
const app = require('../src/app');

beforeEach(() => jest.resetAllMocks());

describe('GET /health', () => {
  it('returns 200 when the database is reachable', async () => {
    db.checkConnection.mockResolvedValue();
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('returns 503 when the database is down', async () => {
    db.checkConnection.mockRejectedValue(new Error('connection refused'));
    const res = await request(app).get('/health');
    expect(res.status).toBe(503);
    expect(res.body.status).toBe('unhealthy');
  });
});
