import api from './axios';

export function listOrders(params) {
  return api.get('/orders', { params });
}

export function getOrder(id) {
  return api.get(`/orders/${id}`);
}

export function createOrder(data) {
  return api.post('/orders', data);
}

export function updateOrderStatus(id, data) {
  return api.put(`/orders/${id}`, data);
}
