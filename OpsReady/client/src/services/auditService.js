import { api } from './api';

export async function fetchAudits(params = {}) {
  const { data } = await api.get('/audits', { params });
  return data;
}

export async function fetchAuditDetails(auditId) {
  const { data } = await api.get(`/audits/${auditId}`);
  return data;
}

export async function fetchRubric() {
  const { data } = await api.get('/audits/rubric');
  return data;
}

export async function fetchAuditReport(auditId) {
  const { data } = await api.get(`/audits/${auditId}/report`);
  return data;
}

export async function downloadAuditPdf(auditId, fileName = 'opsready-audit-report.pdf') {
  const response = await api.get(`/audits/${auditId}/report`, {
    params: { format: 'pdf' },
    responseType: 'blob',
  });

  const blob = new Blob([response.data], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
