import { api } from './api';

export async function fetchDashboardSummary(params = {}) {
  const { data } = await api.get('/dashboard/summary', { params });
  return data;
}
