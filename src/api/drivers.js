import api from './axios';

export function listDrivers(params) {
  return api.get('/drivers', { params });
}

export function getDriver(id) {
  return api.get(`/drivers/${id}`);
}

export function getDriverLocation(id) {
  return api.get(`/drivers/${id}/location`);
}
