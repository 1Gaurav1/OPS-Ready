import { api } from './api';

export async function inspectGitHubRepo(repositoryUrl) {
  const { data } = await api.post('/github/inspect', { repositoryUrl });
  return data;
}
