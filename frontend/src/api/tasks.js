import api from './client';

export const getTasks = (params = {}) => api.get('/tasks', { params }).then((r) => r.data);
export const updateTask = (id, payload) => api.put(`/tasks/${id}`, payload).then((r) => r.data);
export const createTask = (payload) => api.post('/tasks', payload).then((r) => r.data);