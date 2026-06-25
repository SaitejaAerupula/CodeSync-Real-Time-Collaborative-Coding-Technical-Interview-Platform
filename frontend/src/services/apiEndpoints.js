import api from './api';

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data) => api.put('/auth/profile', data),
};

export const roomAPI = {
  create: (data) => api.post('/rooms', data),
  join: (roomCode) => api.post(`/rooms/${roomCode}/join`),
  get: (roomCode) => api.get(`/rooms/${roomCode}`),
  getMy: (params) => api.get('/rooms/my', { params }),
  close: (roomCode) => api.post(`/rooms/${roomCode}/close`),
  runCode: (roomCode, data) => api.post(`/rooms/${roomCode}/run`, data),
  submitReport: (roomCode, data) => api.post(`/rooms/${roomCode}/report`, data),
  getRecording: (roomCode) => api.get(`/rooms/${roomCode}/recording`),
  getReplay: (roomCode) => api.get(`/rooms/${roomCode}/replay`),
  submitTests: (roomCode, data) => api.post(`/rooms/${roomCode}/submit-tests`, data),
};

export const aiAPI = {
  generateQuestions: (data) => api.post('/ai/questions', data),
  analyzeSolution: (data) => api.post('/ai/analyze', data),
  getFeedback: (data) => api.post('/ai/feedback', data),
  getVisibleTests: (problemId) => api.get(`/ai/problems/${problemId}/tests`),
};

export const problemAPI = {
  getAll: (params) => api.get('/problems', { params }),
  getById: (id) => api.get(`/problems/${id}`),
  create: (data) => api.post('/problems', data),
  update: (id, data) => api.put(`/problems/${id}`, data),
  delete: (id) => api.delete(`/problems/${id}`),
};

export const analyticsAPI = {
  getMy: () => api.get('/analytics/me'),
  getPerformance: (params) => api.get('/analytics/performance', { params }),
  getExecutions: (params) => api.get('/analytics/executions', { params }),
};

export const adminAPI = {
  getStats: () => api.get('/admin/stats'),
  getUsers: (params) => api.get('/admin/users', { params }),
  updateUser: (id, data) => api.put(`/admin/users/${id}`, data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  getRooms: (params) => api.get('/admin/rooms', { params }),
  moderateRoom: (id, data) => api.patch(`/admin/rooms/${id}`, data),
  createProblem: (data) => api.post('/admin/problems', data),
  deleteProblem: (id) => api.delete(`/admin/problems/${id}`),
};
