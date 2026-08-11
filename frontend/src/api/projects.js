import api from './client';

export const getProjects = () => api.get('/projects').then((r) => r.data);
export const createProject = (payload) => api.post('/projects', payload).then((r) => r.data);
