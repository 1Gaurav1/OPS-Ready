import { api } from './api';

export async function fetchFindings(params = {}) {
  const { data } = await api.get('/findings', { params });
  return data;
}

export async function fetchFindingDetails(findingId) {
  const { data } = await api.get(`/findings/${findingId}`);
  return data;
}

export async function updateFindingStatus(findingId, status) {
  const { data } = await api.patch(`/findings/${findingId}/status`, { status });
  return data;
}
