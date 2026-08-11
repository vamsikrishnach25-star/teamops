const request = require('supertest');

jest.mock('../models/User');
const User = require('../models/User');
const app = require('../app');
const { authHeader } = require('./helpers');
const { mockQuery } = require('./mockQuery');

afterEach(() => jest.clearAllMocks());

describe('user routes RBAC', () => {
  it('blocks non-admins from every user management endpoint', async () => {
    const header = authHeader({ role: 'manager' });

    expect((await request(app).get('/api/users').set('Authorization', header)).status).toBe(403);
    expect(
      (await request(app).put('/api/users/u2/role').set('Authorization', header).send({ role: 'admin' })).status
    ).toBe(403);
    expect((await request(app).delete('/api/users/u2').set('Authorization', header)).status).toBe(403);
  });
});

describe('GET /api/users', () => {
  it('lets an admin list users', async () => {
    User.find.mockReturnValue(mockQuery([{ _id: 'u1', name: 'Ada' }]));

    const res = await request(app).get('/api/users').set('Authorization', authHeader({ role: 'admin' }));

    expect(res.status).toBe(200);
    expect(res.body.count).toBe(1);
  });
});

describe('PUT /api/users/:id/role', () => {
  it('rejects an invalid role', async () => {
    const res = await request(app)
      .put('/api/users/u2/role')
      .set('Authorization', authHeader({ role: 'admin' }))
      .send({ role: 'superuser' });
    expect(res.status).toBe(400);
  });

  it('prevents an admin from demoting themselves', async () => {
    const res = await request(app)
      .put('/api/users/admin1/role')
      .set('Authorization', authHeader({ role: 'admin', id: 'admin1' }))
      .send({ role: 'viewer' });
    expect(res.status).toBe(400);
  });

  it('404s when the target user does not exist', async () => {
    User.findByIdAndUpdate.mockReturnValue(mockQuery(null));
    const res = await request(app)
      .put('/api/users/ghost/role')
      .set('Authorization', authHeader({ role: 'admin', id: 'admin1' }))
      .send({ role: 'manager' });
    expect(res.status).toBe(404);
  });

  it('updates the role for a valid request', async () => {
    User.findByIdAndUpdate.mockReturnValue(mockQuery({ _id: 'u2', role: 'manager' }));

    const res = await request(app)
      .put('/api/users/u2/role')
      .set('Authorization', authHeader({ role: 'admin', id: 'admin1' }))
      .send({ role: 'manager' });

    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('manager');
  });
});

describe('DELETE /api/users/:id', () => {
  it('prevents an admin from deleting themselves', async () => {
    const res = await request(app)
      .delete('/api/users/admin1')
      .set('Authorization', authHeader({ role: 'admin', id: 'admin1' }));
    expect(res.status).toBe(400);
  });

  it('404s when the target user does not exist', async () => {
    User.findById.mockResolvedValue(null);
    const res = await request(app)
      .delete('/api/users/ghost')
      .set('Authorization', authHeader({ role: 'admin', id: 'admin1' }));
    expect(res.status).toBe(404);
  });

  it('deletes an existing user', async () => {
    const deleteOne = jest.fn().mockResolvedValue();
    User.findById.mockResolvedValue({ _id: 'u2', deleteOne });

    const res = await request(app)
      .delete('/api/users/u2')
      .set('Authorization', authHeader({ role: 'admin', id: 'admin1' }));

    expect(res.status).toBe(200);
    expect(deleteOne).toHaveBeenCalled();
  });
});
