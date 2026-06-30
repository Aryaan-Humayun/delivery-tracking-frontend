import api from './axios';

export function listPendingDrivers() {
  return api.get('/dispatcher/pending-drivers');
}

export function approveDriver(id) {
  return api.put(`/dispatcher/drivers/${id}/approve`);
}

export function rejectDriver(id) {
  return api.put(`/dispatcher/drivers/${id}/reject`);
}
