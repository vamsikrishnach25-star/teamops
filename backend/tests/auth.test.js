const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../models/User');
const User = require('../models/User');
const app = require('../app');

describe('POST /api/auth/register', () => {
  afterEach(() => jest.clearAllMocks());

  it('rejects a request missing required fields', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'a@b.com' });
    expect(res.status).toBe(400);
  });

  it('rejects registering an email that already exists', async () => {
    User.findOne.mockResolvedValue({ _id: '1', email: 'a@b.com' });

    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Ada', email: 'a@b.com', password: 'secret123' });

    expect(res.status).toBe(409);
  });

  it('creates a user and returns a token, defaulting role to viewer', async () => {
    User.findOne.mockResolvedValue(null);
    User.create.mockResolvedValue({
      _id: 'u1',
      name: 'Ada',
      email: 'a@b.com',
      role: 'viewer',
    });

    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Ada', email: 'a@b.com', password: 'secret123' });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user).toMatchObject({ email: 'a@b.com', role: 'viewer' });
    expect(User.create).toHaveBeenCalledWith(
      expect.objectContaining({ role: 'viewer' })
    );
  });
});

describe('POST /api/auth/login', () => {
  afterEach(() => jest.clearAllMocks());

  it('rejects missing credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'a@b.com' });
    expect(res.status).toBe(400);
  });

  it('rejects an unknown email', async () => {
    User.findOne.mockResolvedValue(null);
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nope@b.com', password: 'secret123' });
    expect(res.status).toBe(401);
  });

  it('rejects a wrong password', async () => {
    const bcrypt = require('bcryptjs');
    const hashed = await bcrypt.hash('correct-password', 10);
    User.findOne.mockResolvedValue({ _id: 'u1', email: 'a@b.com', password: hashed, role: 'admin' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'a@b.com', password: 'wrong-password' });

    expect(res.status).toBe(401);
  });

  it('logs in successfully with correct credentials', async () => {
    const bcrypt = require('bcryptjs');
    const hashed = await bcrypt.hash('correct-password', 10);
    User.findOne.mockResolvedValue({
      _id: 'u1',
      name: 'Ada',
      email: 'a@b.com',
      password: hashed,
      role: 'admin',
    });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'a@b.com', password: 'correct-password' });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(jwt.verify(res.body.token, process.env.JWT_SECRET)).toMatchObject({
      id: 'u1',
      role: 'admin',
    });
  });
});

describe('GET /api/auth/me', () => {
  afterEach(() => jest.clearAllMocks());

  it('rejects requests with no token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('rejects an invalid token', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', 'Bearer not-a-real-token');
    expect(res.status).toBe(401);
  });

  it('returns the current user for a valid token', async () => {
    const { mockQuery } = require('./mockQuery');
    const { authHeader } = require('./helpers');
    User.findById.mockReturnValue(mockQuery({ _id: 'u1', name: 'Ada', role: 'admin' }));

    const res = await request(app).get('/api/auth/me').set('Authorization', authHeader({ id: 'u1', role: 'admin' }));

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ name: 'Ada', role: 'admin' });
  });
});
