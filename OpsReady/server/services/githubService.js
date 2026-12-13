const AppError = require('../utils/AppError');

function parseGitHubRepoUrl(repositoryUrl) {
  if (!repositoryUrl || typeof repositoryUrl !== 'string') {
    throw new AppError('A valid GitHub repository URL is required.', 400);
  }

  let parsed;
  try {
    parsed = new URL(repositoryUrl.trim());
  } catch {
    throw new AppError('Repository URL is not a valid URL.', 400);
  }

  if (parsed.hostname !== 'github.com' && parsed.hostname !== 'www.github.com') {
    throw new AppError('Only github.com repository URLs are supported.', 400);
  }

  const segments = parsed.pathname
    .replace(/\.git$/i, '')
    .split('/')
    .filter(Boolean);

  if (segments.length < 2) {
    throw new AppError(
      'GitHub URL must include both owner and repository (e.g. https://github.com/org/repo).',
      400
    );
  }

  return {
    owner: segments[0],
    repo: segments[1],
  };
}

async function githubFetchJson(url, fetchImpl = fetch) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'OpsReady-Auditor',
  };

  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const response = await fetchImpl(url, { headers });
  return response;
}

async function inspectGitHubRepository(repositoryUrl, fetchImpl = fetch) {
  const { owner, repo } = parseGitHubRepoUrl(repositoryUrl);
  const baseUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;

  let repoRes;
  try {
    repoRes = await githubFetchJson(baseUrl, fetchImpl);
  } catch {
    throw new AppError(
      'Unable to reach GitHub API. Check network connectivity and try again.',
      502
    );
  }

  if (repoRes.status === 404) {
    throw new AppError(
      'GitHub repository not found or requires a server-side GITHUB_TOKEN for private access.',
      404
    );
  }

  if (repoRes.status === 403 || repoRes.status === 429) {
    throw new AppError(
      'GitHub API rate limit exceeded. Configure GITHUB_TOKEN on the server or retry later.',
      429
    );
  }

  if (!repoRes.ok) {
    throw new AppError(
      `GitHub API returned an unexpected status (${repoRes.status}).`,
      502
    );
  }

  const repoData = await repoRes.json();

  const [readmeRes, dockerfileRes, workflowsRes] = await Promise.all([
    githubFetchJson(`${baseUrl}/readme`, fetchImpl).catch(() => ({ ok: false })),
    githubFetchJson(`${baseUrl}/contents/Dockerfile`, fetchImpl).catch(() => ({ ok: false })),
    githubFetchJson(`${baseUrl}/contents/.github/workflows`, fetchImpl).catch(() => ({ ok: false })),
  ]);

  let workflowFiles = [];
  if (workflowsRes.ok) {
    const workflowsPayload = await workflowsRes.json().catch(() => []);
    if (Array.isArray(workflowsPayload)) {
      workflowFiles = workflowsPayload
        .filter((item) => item && item.type === 'file')
        .map((item) => item.name);
    }
  }

  return {
    repository: {
      name: repoData.name,
      fullName: repoData.full_name,
      description: repoData.description || '',
      defaultBranch: repoData.default_branch,
      private: Boolean(repoData.private),
      language: repoData.language || 'Unknown',
      openIssuesCount: repoData.open_issues_count ?? 0,
      pushedAt: repoData.pushed_at,
      htmlUrl: repoData.html_url,
    },
    evidence: {
      hasReadme: Boolean(readmeRes.ok),
      hasDockerfile: Boolean(dockerfileRes.ok),
      hasGithubActions: workflowFiles.length > 0,
      workflowFiles,
    },
    disclaimer:
      'Repository metadata is supplementary evidence only and does not verify production operational readiness.',
  };
}

module.exports = {
  parseGitHubRepoUrl,
  inspectGitHubRepository,
};
