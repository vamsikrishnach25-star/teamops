import api from './client';

export const getUsers = () => api.get('/users').then((r) => r.data);
export const updateUserRole = (id, role) => api.put(`/users/${id}/role`, { role }).then((r) => r.data);
export const deleteUser = (id) => api.delete(`/users/${id}`).then((r) => r.data);