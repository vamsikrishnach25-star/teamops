const request = require('supertest');

jest.mock('../models/Task');
jest.mock('../models/Project');
const Task = require('../models/Task');
const Project = require('../models/Project');
const app = require('../app');
const { authHeader } = require('./helpers');
const { mockQuery } = require('./mockQuery');

afterEach(() => jest.clearAllMocks());

describe('POST /api/tasks', () => {
  it('blocks viewers at the route level', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set('Authorization', authHeader({ role: 'viewer' }))
      .send({ title: 'Do it', project: 'p1' });
    expect(res.status).toBe(403);
  });

  it('requires a title and project', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set('Authorization', authHeader({ role: 'manager' }))
      .send({ title: 'Do it' });
    expect(res.status).toBe(400);
  });

  it('404s when the project does not exist', async () => {
    Project.findById.mockResolvedValue(null);

    const res = await request(app)
      .post('/api/tasks')
      .set('Authorization', authHeader({ role: 'manager' }))
      .send({ title: 'Do it', project: 'p1' });

    expect(res.status).toBe(404);
  });

  it('creates a task when the project exists', async () => {
    Project.findById.mockResolvedValue({ _id: 'p1' });
    Task.create.mockResolvedValue({ _id: 't1', title: 'Do it', project: 'p1', status: 'todo' });

    const res = await request(app)
      .post('/api/tasks')
      .set('Authorization', authHeader({ role: 'manager', id: 'mgr1' }))
      .send({ title: 'Do it', project: 'p1' });

    expect(res.status).toBe(201);
    expect(Task.create).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Do it', project: 'p1', createdBy: 'mgr1' })
    );
  });
});

describe('GET /api/tasks', () => {
  it('scopes contributors/viewers to their own tasks', async () => {
    Task.find.mockReturnValue(mockQuery([]));

    const res = await request(app)
      .get('/api/tasks')
      .set('Authorization', authHeader({ role: 'viewer', id: 'v1' }));

    expect(res.status).toBe(200);
    expect(Task.find).toHaveBeenCalledWith({
      $or: [{ assignedTo: 'v1' }, { createdBy: 'v1' }],
    });
  });

  it('does not scope admins/managers', async () => {
    Task.find.mockReturnValue(mockQuery([]));

    const res = await request(app)
      .get('/api/tasks')
      .set('Authorization', authHeader({ role: 'admin' }));

    expect(res.status).toBe(200);
    expect(Task.find).toHaveBeenCalledWith({});
  });
});

describe('GET /api/tasks/:id', () => {
  it('404s when missing', async () => {
    Task.findById.mockReturnValue(mockQuery(null));
    const res = await request(app)
      .get('/api/tasks/t1')
      .set('Authorization', authHeader({ role: 'admin' }));
    expect(res.status).toBe(404);
  });

  it('denies a viewer who does not own the task', async () => {
    Task.findById.mockReturnValue(
      mockQuery({ _id: 't1', assignedTo: { _id: 'someone-else' }, createdBy: { _id: 'someone-else' } })
    );
    const res = await request(app)
      .get('/api/tasks/t1')
      .set('Authorization', authHeader({ role: 'viewer', id: 'v1' }));
    expect(res.status).toBe(403);
  });

  it('allows the assignee', async () => {
    Task.findById.mockReturnValue(
      mockQuery({ _id: 't1', assignedTo: { _id: 'v1' }, createdBy: { _id: 'someone-else' } })
    );
    const res = await request(app)
      .get('/api/tasks/t1')
      .set('Authorization', authHeader({ role: 'viewer', id: 'v1' }));
    expect(res.status).toBe(200);
  });
});

describe('PUT /api/tasks/:id', () => {
  it('blocks a contributor from editing a task that is not theirs', async () => {
    Task.findById.mockResolvedValue({ _id: 't1', assignedTo: 'someone-else' });

    const res = await request(app)
      .put('/api/tasks/t1')
      .set('Authorization', authHeader({ role: 'contributor', id: 'c1' }))
      .send({ status: 'done' });

    expect(res.status).toBe(403);
  });

  it('lets a contributor update only the status of their own task', async () => {
    const save = jest.fn().mockResolvedValue();
    const task = { _id: 't1', assignedTo: 'c1', title: 'Original', status: 'todo', save };
    Task.findById.mockResolvedValue(task);

    const res = await request(app)
      .put('/api/tasks/t1')
      .set('Authorization', authHeader({ role: 'contributor', id: 'c1' }))
      .send({ status: 'done', title: 'Hijacked title' });

    expect(res.status).toBe(200);
    expect(task.status).toBe('done');
    expect(task.title).toBe('Original'); // field-level restriction: title untouched
    expect(save).toHaveBeenCalled();
  });

  it('lets a manager fully edit a task', async () => {
    const save = jest.fn().mockResolvedValue();
    const task = { _id: 't1', assignedTo: 'c1', title: 'Original', status: 'todo', save };
    Task.findById.mockResolvedValue(task);

    const res = await request(app)
      .put('/api/tasks/t1')
      .set('Authorization', authHeader({ role: 'manager' }))
      .send({ title: 'Updated title', priority: 'high' });

    expect(res.status).toBe(200);
    expect(task.title).toBe('Updated title');
    expect(task.priority).toBe('high');
  });

  it('blocks viewers at the route level', async () => {
    const res = await request(app)
      .put('/api/tasks/t1')
      .set('Authorization', authHeader({ role: 'viewer' }))
      .send({ status: 'done' });
    expect(res.status).toBe(403);
  });
});

describe('DELETE /api/tasks/:id', () => {
  it('blocks contributors at the route level', async () => {
    const res = await request(app)
      .delete('/api/tasks/t1')
      .set('Authorization', authHeader({ role: 'contributor' }));
    expect(res.status).toBe(403);
  });

  it('lets a manager delete a task', async () => {
    const deleteOne = jest.fn().mockResolvedValue();
    Task.findById.mockResolvedValue({ _id: 't1', deleteOne });

    const res = await request(app)
      .delete('/api/tasks/t1')
      .set('Authorization', authHeader({ role: 'manager' }));

    expect(res.status).toBe(200);
    expect(deleteOne).toHaveBeenCalled();
  });
});
