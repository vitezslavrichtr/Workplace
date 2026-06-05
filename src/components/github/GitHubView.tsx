import { useState, useEffect } from 'react'
import { GitBranch, RefreshCw, Lock, Unlock, GitCommit, ExternalLink, AlertCircle } from 'lucide-react'
import { getAuthenticatedUser, listPrivateRepos, getRepoCommits } from '../../lib/github'
import { useAppStore } from '../../store/useAppStore'
import { format } from 'date-fns'
import { cs } from 'date-fns/locale'
import type { GitHubRepo } from '../../types'

export function GitHubView() {
  const { githubToken, setGithubToken } = useAppStore()
  const [tokenInput, setTokenInput] = useState('')
  const [user, setUser] = useState<{ login: string; avatar_url: string; name: string } | null>(null)
  const [repos, setRepos] = useState<GitHubRepo[]>([])
  const [commits, setCommits] = useState<Record<string, { sha: string; commit: { message: string; author: { date: string } } }[]>>({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [expandedRepo, setExpandedRepo] = useState<string | null>(null)

  async function load(token?: string) {
    const t = token ?? githubToken
    if (!t) return
    setLoading(true)
    setError(null)
    try {
      const [u, r] = await Promise.all([
        getAuthenticatedUser(),
        listPrivateRepos(),
      ])
      setUser(u)
      setRepos(r)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Chyba připojení k GitHub')
    } finally {
      setLoading(false)
    }
  }

  async function loadCommits(repo: GitHubRepo) {
    if (commits[repo.full_name]) {
      setExpandedRepo(expandedRepo === repo.full_name ? null : repo.full_name)
      return
    }
    setExpandedRepo(repo.full_name)
    try {
      const [owner, name] = repo.full_name.split('/')
      const c = await getRepoCommits(owner, name)
      setCommits((prev) => ({ ...prev, [repo.full_name]: c }))
    } catch {
      // silently fail
    }
  }

  function handleConnect() {
    if (!tokenInput.trim()) return
    setGithubToken(tokenInput.trim())
    load(tokenInput.trim())
    setTokenInput('')
  }

  useEffect(() => {
    if (githubToken) load()
  }, [])

  if (!githubToken) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#0d0d0d] p-6">
        <div className="max-w-md w-full space-y-4">
          <div className="flex items-center gap-3">
            <GitBranch size={24} className="text-white" />
            <h2 className="text-xl font-semibold text-white">Připojit GitHub</h2>
          </div>
          <p className="text-[#666] text-sm">
            Vytvoř Personal Access Token na <code className="text-[#888]">github.com → Settings → Developer settings → Personal access tokens</code> s právy <code className="text-[#888]">repo</code>.
          </p>
          <div className="flex gap-2">
            <input
              type="password"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleConnect()}
              placeholder="ghp_..."
              className="flex-1 bg-[#141414] border border-[#2a2a2a] rounded-lg px-3 py-2.5 text-white text-sm placeholder-[#555] focus:outline-none focus:border-[#444] font-mono"
            />
            <button
              onClick={handleConnect}
              disabled={!tokenInput.trim()}
              className="px-4 py-2.5 bg-white text-black rounded-lg text-sm font-medium disabled:opacity-40 hover:bg-[#eee] transition-colors"
            >
              Připojit
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-auto p-6 bg-[#0d0d0d]">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {user?.avatar_url && (
              <img src={user.avatar_url} className="w-8 h-8 rounded-full" alt="" />
            )}
            <div>
              <h2 className="text-base font-semibold text-white">{user?.name || user?.login}</h2>
              <p className="text-xs text-[#555]">@{user?.login}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => load()}
              disabled={loading}
              className="flex items-center gap-2 text-sm text-[#666] hover:text-white transition-colors"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            </button>
            <button
              onClick={() => { setGithubToken(''); setUser(null); setRepos([]) }}
              className="text-xs text-[#555] hover:text-red-400 transition-colors"
            >
              Odpojit
            </button>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl px-4 py-3 text-sm">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        <p className="text-sm text-[#555]">{repos.length} repozitářů</p>

        <div className="space-y-2">
          {repos.map((repo) => (
            <div key={repo.id} className="bg-[#141414] border border-[#2a2a2a] rounded-xl overflow-hidden">
              <button
                onClick={() => loadCommits(repo)}
                className="w-full px-4 py-3 flex items-center gap-3 text-left hover:bg-[#1a1a1a] transition-colors"
              >
                {repo.private ? (
                  <Lock size={14} className="text-[#555] flex-shrink-0" />
                ) : (
                  <Unlock size={14} className="text-[#555] flex-shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white font-medium">{repo.name}</p>
                  {repo.description && (
                    <p className="text-xs text-[#555] truncate mt-0.5">{repo.description}</p>
                  )}
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  {repo.language && (
                    <span className="text-xs text-[#555]">{repo.language}</span>
                  )}
                  <span className="text-[10px] text-[#444]">
                    {format(new Date(repo.updated_at), 'd. M.', { locale: cs })}
                  </span>
                  <a
                    href={repo.html_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="text-[#444] hover:text-white transition-colors"
                  >
                    <ExternalLink size={12} />
                  </a>
                </div>
              </button>

              {expandedRepo === repo.full_name && commits[repo.full_name] && (
                <div className="border-t border-[#1e1e1e] px-4 py-2 space-y-1">
                  {commits[repo.full_name].slice(0, 10).map((c) => (
                    <div key={c.sha} className="flex items-start gap-2 py-1">
                      <GitCommit size={12} className="text-[#444] flex-shrink-0 mt-0.5" />
                      <p className="text-xs text-[#666] flex-1 leading-relaxed">
                        {c.commit.message.split('\n')[0]}
                      </p>
                      <span className="text-[10px] text-[#444] flex-shrink-0">
                        {format(new Date(c.commit.author.date), 'd. M.', { locale: cs })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
