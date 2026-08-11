const request = require('supertest');
const app = require('../app');

describe('GET /api/health', () => {
  it('reports the API is up', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', message: 'TeamOps API running' });
  });
});

describe('unknown route', () => {
  it('falls through to the 404 handler', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.message).toMatch(/route not found/i);
  });
});
