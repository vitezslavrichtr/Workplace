const GITHUB_TOKEN_KEY = 'canvas_github_token'

export function getGithubToken(): string | null {
  return localStorage.getItem(GITHUB_TOKEN_KEY)
}

export function setGithubToken(token: string) {
  localStorage.setItem(GITHUB_TOKEN_KEY, token)
}

export function clearGithubToken() {
  localStorage.removeItem(GITHUB_TOKEN_KEY)
}

async function githubFetch(path: string, options?: RequestInit) {
  const token = getGithubToken()
  const res = await fetch(`https://api.github.com${path}`, {
    ...options,
    headers: {
      'Accept': 'application/vnd.github.v3+json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      ...options?.headers,
    },
  })
  if (!res.ok) throw new Error(`GitHub API error: ${res.status} ${res.statusText}`)
  return res.json()
}

export async function getAuthenticatedUser() {
  return githubFetch('/user')
}

export async function listRepos(username: string) {
  return githubFetch(`/users/${username}/repos?sort=updated&per_page=50`)
}

export async function listPrivateRepos() {
  return githubFetch('/user/repos?visibility=all&sort=updated&per_page=50')
}

export async function getRepoCommits(owner: string, repo: string, since?: string) {
  const params = since ? `?since=${since}&per_page=30` : '?per_page=30'
  return githubFetch(`/repos/${owner}/${repo}/commits${params}`)
}

export async function createOrUpdateFile(
  owner: string,
  repo: string,
  path: string,
  message: string,
  content: string,
  sha?: string,
) {
  return githubFetch(`/repos/${owner}/${repo}/contents/${path}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, content: btoa(content), ...(sha ? { sha } : {}) }),
  })
}

export async function getFile(owner: string, repo: string, path: string) {
  return githubFetch(`/repos/${owner}/${repo}/contents/${path}`)
}
