const request = require('supertest');

jest.mock('../models/Project');
const Project = require('../models/Project');
const app = require('../app');
const { authHeader } = require('./helpers');
const { mockQuery } = require('./mockQuery');

afterEach(() => jest.clearAllMocks());

describe('POST /api/projects', () => {
  it('blocks unauthenticated requests', async () => {
    const res = await request(app).post('/api/projects').send({ name: 'X' });
    expect(res.status).toBe(401);
  });

  it('blocks contributors at the route level', async () => {
    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', authHeader({ role: 'contributor' }))
      .send({ name: 'X' });
    expect(res.status).toBe(403);
  });

  it('requires a name', async () => {
    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', authHeader({ role: 'manager' }))
      .send({});
    expect(res.status).toBe(400);
  });

  it('lets a manager create a project', async () => {
    Project.create.mockResolvedValue({ _id: 'p1', name: 'Launch', members: [] });

    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', authHeader({ role: 'manager', id: 'mgr1' }))
      .send({ name: 'Launch' });

    expect(res.status).toBe(201);
    expect(Project.create).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Launch', createdBy: 'mgr1' })
    );
  });
});

describe('GET /api/projects', () => {
  it('gives admins an unfiltered query', async () => {
    Project.find.mockReturnValue(mockQuery([]));

    const res = await request(app).get('/api/projects').set('Authorization', authHeader({ role: 'admin' }));

    expect(res.status).toBe(200);
    expect(Project.find).toHaveBeenCalledWith();
  });

  it('scopes non-admins to their own projects', async () => {
    Project.find.mockReturnValue(mockQuery([]));

    const res = await request(app)
      .get('/api/projects')
      .set('Authorization', authHeader({ role: 'contributor', id: 'c1' }));

    expect(res.status).toBe(200);
    expect(Project.find).toHaveBeenCalledWith({
      $or: [{ members: 'c1' }, { createdBy: 'c1' }],
    });
  });
});

describe('GET /api/projects/:id', () => {
  it('returns 404 when missing', async () => {
    Project.findById.mockReturnValue(mockQuery(null));

    const res = await request(app)
      .get('/api/projects/507f1f77bcf86cd799439011')
      .set('Authorization', authHeader({ role: 'admin' }));

    expect(res.status).toBe(404);
  });

  it('denies non-members', async () => {
    Project.findById.mockReturnValue(
      mockQuery({ _id: 'p1', members: [], createdBy: 'someone-else' })
    );

    const res = await request(app)
      .get('/api/projects/p1')
      .set('Authorization', authHeader({ role: 'contributor', id: 'c1' }));

    expect(res.status).toBe(403);
  });

  it('allows the project creator', async () => {
    Project.findById.mockReturnValue(
      mockQuery({ _id: 'p1', members: [], createdBy: 'c1' })
    );

    const res = await request(app)
      .get('/api/projects/p1')
      .set('Authorization', authHeader({ role: 'contributor', id: 'c1' }));

    expect(res.status).toBe(200);
  });
});

describe('PUT /api/projects/:id', () => {
  it('blocks a manager who did not create the project', async () => {
    Project.findById.mockResolvedValue({ _id: 'p1', createdBy: 'other-manager' });

    const res = await request(app)
      .put('/api/projects/p1')
      .set('Authorization', authHeader({ role: 'manager', id: 'mgr1' }))
      .send({ name: 'New name' });

    expect(res.status).toBe(403);
  });

  it('allows the creator to update their project', async () => {
    const save = jest.fn().mockResolvedValue();
    Project.findById.mockResolvedValue({ _id: 'p1', createdBy: 'mgr1', name: 'Old', save });

    const res = await request(app)
      .put('/api/projects/p1')
      .set('Authorization', authHeader({ role: 'manager', id: 'mgr1' }))
      .send({ name: 'New name' });

    expect(res.status).toBe(200);
    expect(save).toHaveBeenCalled();
    expect(res.body.project.name).toBe('New name');
  });
});

describe('DELETE /api/projects/:id', () => {
  it('blocks managers at the route level', async () => {
    const res = await request(app)
      .delete('/api/projects/p1')
      .set('Authorization', authHeader({ role: 'manager' }));
    expect(res.status).toBe(403);
  });

  it('lets admins delete a project', async () => {
    const deleteOne = jest.fn().mockResolvedValue();
    Project.findById.mockResolvedValue({ _id: 'p1', deleteOne });

    const res = await request(app)
      .delete('/api/projects/p1')
      .set('Authorization', authHeader({ role: 'admin' }));

    expect(res.status).toBe(200);
    expect(deleteOne).toHaveBeenCalled();
  });
});
