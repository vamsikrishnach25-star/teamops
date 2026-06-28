import api from './client';

export const getOverview = () => api.get('/reports/overview').then((r) => r.data);
export const getTaskSummary = () => api.get('/reports/task-summary').then((r) => r.data);
export const getWorkload = () => api.get('/reports/workload').then((r) => r.data);
