import axios from 'axios';

const resolveApiBaseUrl = () => {
  const raw = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
  if (!raw) return '/api';
  return raw.endsWith('/api') ? raw : `${raw}/api`;
};

const api = axios.create({
  baseURL: resolveApiBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('teamup_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = error.config?.url || '';
    const isAuthAttempt = requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (error.response?.status === 401 && !isAuthAttempt && localStorage.getItem('teamup_token')) {
      localStorage.removeItem('teamup_token');
      localStorage.removeItem('teamup_user');
      window.dispatchEvent(new CustomEvent('teamup:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
};

export const userAPI = {
  getAll: (params) => api.get('/users', { params }),
  getById: (id) => api.get(`/users/${id}`),
  updateProfile: (data) => api.put('/users/profile', data),
};

export const projectAPI = {
  getAll: (params) => api.get('/projects', { params }),
  getById: (id) => api.get(`/projects/${id}`),
  create: (data) => api.post('/projects', data),
  update: (id, data) => api.put(`/projects/${id}`, data),
  remove: (id) => api.delete(`/projects/${id}`),
};

export const teamAPI = {
  getMyTeams: () => api.get('/teams/my'),
  getByProject: (projectId) => api.get(`/teams/project/${projectId}`),
  updateMemberRole: (teamId, memberId, roleInTeam) =>
    api.patch(`/teams/${teamId}/members/${memberId}`, { roleInTeam }),
  removeMember: (teamId, memberId) => api.delete(`/teams/${teamId}/members/${memberId}`),
};

export const invitationAPI = {
  getAll: () => api.get('/invitations'),
  send: (data) => api.post('/invitations', data),
  respond: (id, status) => api.patch(`/invitations/${id}/respond`, { status }),
  cancel: (id) => api.patch(`/invitations/${id}/cancel`),
};

export const joinRequestAPI = {
  getAll: () => api.get('/join-requests'),
  create: (data) => api.post('/join-requests', data),
  review: (id, data) => api.patch(`/join-requests/${id}/review`, data),
  withdraw: (id) => api.patch(`/join-requests/${id}/withdraw`),
};

export const taskAPI = {
  getMyTasks: () => api.get('/tasks/my'),
  getByProject: (projectId, params) => api.get(`/tasks/project/${projectId}`, { params }),
  create: (data) => api.post('/tasks', data),
  update: (id, data) => api.put(`/tasks/${id}`, data),
  remove: (id) => api.delete(`/tasks/${id}`),
};

export const messageAPI = {
  getByProject: (projectId) => api.get(`/messages/project/${projectId}`),
  send: (data) => api.post('/messages', data),
  remove: (id) => api.delete(`/messages/${id}`),
};

export const reportAPI = {
  create: (data) => api.post('/reports', data),
  getMyReports: () => api.get('/reports/my'),
};

export const adminAPI = {
  getStats: () => api.get('/admin/stats'),
  getUsers: (params) => api.get('/admin/users', { params }),
  updateUser: (id, data) => api.patch(`/admin/users/${id}`, data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  getProjects: () => api.get('/admin/projects'),
  updateProject: (id, data) => api.patch(`/admin/projects/${id}`, data),
  getReports: (params) => api.get('/admin/reports', { params }),
  resolveReport: (id, data) => api.patch(`/admin/reports/${id}`, data),
};

export default api;
