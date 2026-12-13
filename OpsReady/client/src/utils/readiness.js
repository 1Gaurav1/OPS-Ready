export function getReadinessVariant(classification) {
  switch (classification) {
    case 'Excellent':
      return 'success';
    case 'Good':
      return 'info';
    case 'Needs Attention':
      return 'warning';
    case 'Critical':
      return 'critical';
    default:
      return 'neutral';
  }
}

export function getScoreTextClass(score) {
  if (score === null || score === undefined) return 'text-slate-400';
  if (score >= 90) return 'text-emerald-600';
  if (score >= 75) return 'text-indigo-600';
  if (score >= 50) return 'text-amber-600';
  return 'text-red-600';
}

export function getScoreBarClass(score) {
  if (score === null || score === undefined) return 'bg-slate-300';
  if (score >= 90) return 'bg-emerald-500';
  if (score >= 75) return 'bg-indigo-500';
  if (score >= 50) return 'bg-amber-500';
  return 'bg-red-500';
}

export function getSeverityVariant(severity) {
  switch (severity) {
    case 'critical':
      return 'critical';
    case 'high':
      return 'warning';
    case 'medium':
      return 'info';
    default:
      return 'neutral';
  }
}

export function getFindingStatusVariant(status) {
  switch (status) {
    case 'resolved':
      return 'success';
    case 'in_progress':
      return 'info';
    case 'open':
      return 'warning';
    default:
      return 'neutral';
  }
}

export function formatFindingStatusLabel(status) {
  if (status === 'in_progress') return 'In Progress';
  if (status === 'resolved') return 'Resolved';
  if (status === 'open') return 'Open';
  return status || 'Unknown';
}

export function getServiceStatusVariant(status) {
  switch (status) {
    case 'active':
      return 'success';
    case 'maintenance':
      return 'warning';
    case 'deprecated':
    case 'archived':
      return 'neutral';
    default:
      return 'neutral';
  }
}
