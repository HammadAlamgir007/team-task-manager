import api from './client';

export const tasksApi = {
  list:   (params) => api.get('/tasks', { params }),
  get:    (id)           => api.get(`/tasks/${id}`),
  create: (data)         => api.post('/tasks', data),
  update: (id, data)     => api.put(`/tasks/${id}`, data),
  remove: (id)           => api.delete(`/tasks/${id}`),
};
