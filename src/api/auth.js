import api from './axios';

export function login(email, password) {
  return api.post('/auth/login', { email, password });
}

export function register(data) {
  return api.post('/auth/register', data);
}

export function logout() {
  return api.post('/auth/logout');
}
