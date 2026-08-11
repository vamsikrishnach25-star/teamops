const request = require('supertest');

jest.mock('../models/Task');
jest.mock('../models/Project');
jest.mock('../models/User');
const Task = require('../models/Task');
const Project = require('../models/Project');
const User = require('../models/User');
const app = require('../app');
const { authHeader } = require('./helpers');

afterEach(() => jest.clearAllMocks());

describe('report routes RBAC', () => {
  it('blocks contributors from every report endpoint', async () => {
    const header = authHeader({ role: 'contributor' });
    const endpoints = ['/api/reports/overview', '/api/reports/task-summary', '/api/reports/workload'];

    for (const url of endpoints) {
      const res = await request(app).get(url).set('Authorization', header);
      expect(res.status).toBe(403);
    }
  });
});

describe('GET /api/reports/overview', () => {
  it('returns counts and a computed completion rate', async () => {
    Project.countDocuments.mockResolvedValue(2);
    Task.countDocuments.mockResolvedValueOnce(10).mockResolvedValueOnce(4); // total, then done
    User.countDocuments.mockResolvedValue(5);

    const res = await request(app)
      .get('/api/reports/overview')
      .set('Authorization', authHeader({ role: 'manager' }));

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      totalProjects: 2,
      totalTasks: 10,
      totalUsers: 5,
      doneTasks: 4,
      completionRate: 40,
    });
  });

  it('returns 0% completion when there are no tasks', async () => {
    Project.countDocuments.mockResolvedValue(0);
    Task.countDocuments.mockResolvedValue(0);
    User.countDocuments.mockResolvedValue(0);

    const res = await request(app)
      .get('/api/reports/overview')
      .set('Authorization', authHeader({ role: 'admin' }));

    expect(res.body.completionRate).toBe(0);
  });
});

describe('GET /api/reports/task-summary', () => {
  it('rejects a malformed project id', async () => {
    const res = await request(app)
      .get('/api/reports/task-summary?project=not-an-id')
      .set('Authorization', authHeader({ role: 'admin' }));
    expect(res.status).toBe(400);
  });

  it('normalizes counts across all four statuses', async () => {
    Task.aggregate.mockResolvedValue([
      { _id: 'todo', count: 3 },
      { _id: 'done', count: 2 },
    ]);

    const res = await request(app)
      .get('/api/reports/task-summary')
      .set('Authorization', authHeader({ role: 'admin' }));

    expect(res.status).toBe(200);
    expect(res.body.summary).toEqual({
      todo: 3,
      'in-progress': 0,
      review: 0,
      done: 2,
    });
  });
});

describe('GET /api/reports/workload', () => {
  it('returns the per-user breakdown from the aggregation', async () => {
    Task.aggregate.mockResolvedValue([
      { userId: 'u1', name: 'Ada', email: 'a@b.com', role: 'contributor', totalTasks: 5, done: 2, inProgress: 1 },
    ]);

    const res = await request(app)
      .get('/api/reports/workload')
      .set('Authorization', authHeader({ role: 'manager' }));

    expect(res.status).toBe(200);
    expect(res.body.workload).toHaveLength(1);
    expect(res.body.workload[0]).toMatchObject({ name: 'Ada', totalTasks: 5 });
  });
});
