import { api } from './api';

export async function fetchServices(params = {}) {
  const { data } = await api.get('/services', { params });
  return data;
}

export async function fetchServiceDetails(serviceId) {
  const { data } = await api.get(`/services/${serviceId}`);
  return data;
}

export async function createService(payload) {
  const { data } = await api.post('/services', payload);
  return data;
}

export async function updateService(serviceId, payload) {
  const { data } = await api.put(`/services/${serviceId}`, payload);
  return data;
}

export async function deleteService(serviceId) {
  const { data } = await api.delete(`/services/${serviceId}`);
  return data;
}

export async function runServiceAudit(serviceId) {
  const { data } = await api.post(`/services/${serviceId}/audit`);
  return data;
}
