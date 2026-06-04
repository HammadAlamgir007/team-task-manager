import api from './client';

export const teamsApi = {
  list:         ()             => api.get('/teams'),
  get:          (id)           => api.get(`/teams/${id}`),
  create:       (data)         => api.post('/teams', data),
  update:       (id, data)     => api.put(`/teams/${id}`, data),
  remove:       (id)           => api.delete(`/teams/${id}`),
  addMember:    (teamId, data) => api.post(`/teams/${teamId}/members`, data),
  removeMember: (teamId, uid)  => api.delete(`/teams/${teamId}/members/${uid}`),
  invite:       (teamId, data) => api.post(`/teams/${teamId}/invite`, data),
};
