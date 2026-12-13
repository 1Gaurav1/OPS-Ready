import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const {
  inspectGitHubRepository,
  parseGitHubRepoUrl,
} = require('../services/githubService');

describe('GitHub Repository Inspection Service', () => {
  it('parses valid GitHub URLs and rejects unsupported hosts', () => {
    expect(parseGitHubRepoUrl('https://github.com/vercel/next.js')).toEqual({
      owner: 'vercel',
      repo: 'next.js',
    });

    expect(() => parseGitHubRepoUrl('https://gitlab.com/org/repo')).toThrow(
      /github\.com/
    );
  });

  it('collects supplementary evidence from mocked GitHub API responses', async () => {
    const fakeFetch = async (url) => {
      if (url.endsWith('/repos/acme/ops-service')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            name: 'ops-service',
            full_name: 'acme/ops-service',
            description: 'Demo microservice',
            default_branch: 'main',
            private: false,
            language: 'JavaScript',
            open_issues_count: 3,
            pushed_at: '2026-12-01T00:00:00Z',
            html_url: 'https://github.com/acme/ops-service',
          }),
        };
      }
      if (url.endsWith('/readme')) {
        return { ok: true, status: 200 };
      }
      if (url.endsWith('/contents/Dockerfile')) {
        return { ok: false, status: 404 };
      }
      if (url.endsWith('/contents/.github/workflows')) {
        return {
          ok: true,
          status: 200,
          json: async () => [{ name: 'ci.yml', type: 'file' }],
        };
      }
      return { ok: false, status: 404 };
    };

    const result = await inspectGitHubRepository(
      'https://github.com/acme/ops-service',
      fakeFetch
    );

    expect(result.repository.fullName).toBe('acme/ops-service');
    expect(result.evidence.hasReadme).toBe(true);
    expect(result.evidence.hasDockerfile).toBe(false);
    expect(result.evidence.hasGithubActions).toBe(true);
    expect(result.evidence.workflowFiles).toEqual(['ci.yml']);
    expect(result.disclaimer).toContain('supplementary evidence');
  });
});
