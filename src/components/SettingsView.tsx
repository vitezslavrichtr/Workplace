import { useState } from 'react'
import { Plus, Trash2, ExternalLink } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'

export function SettingsView() {
  const { addonSlugs, setAddonSlugs, githubToken, setGithubToken } = useAppStore()
  const [newSlug, setNewSlug] = useState('')
  const [ghToken, setGhToken] = useState(githubToken)

  function addSlug() {
    const slug = newSlug.trim()
    if (!slug || addonSlugs.includes(slug)) return
    setAddonSlugs([...addonSlugs, slug])
    setNewSlug('')
  }

  function removeSlug(slug: string) {
    setAddonSlugs(addonSlugs.filter((s) => s !== slug))
  }

  return (
    <div className="flex-1 overflow-auto p-6 bg-[#0d0d0d]">
      <div className="max-w-2xl mx-auto space-y-8">
        <h2 className="text-xl font-semibold text-white">Nastavení</h2>

        {/* Firefox AMO */}
        <section className="space-y-4">
          <div>
            <h3 className="text-base font-medium text-white">Firefox rozšíření (AMO)</h3>
            <p className="text-xs text-[#555] mt-1">
              Přidej slug rozšíření z{' '}
              <a
                href="https://addons.mozilla.org"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#888] hover:text-white inline-flex items-center gap-1"
              >
                addons.mozilla.org <ExternalLink size={10} />
              </a>
              . Slug je část URL: addons.mozilla.org/addon/<strong>tvuj-slug</strong>
            </p>
          </div>

          <div className="flex gap-2">
            <input
              value={newSlug}
              onChange={(e) => setNewSlug(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addSlug()}
              placeholder="napr. ublock-origin"
              className="flex-1 bg-[#141414] border border-[#2a2a2a] rounded-lg px-3 py-2.5 text-white text-sm placeholder-[#555] focus:outline-none focus:border-[#444]"
            />
            <button
              onClick={addSlug}
              disabled={!newSlug.trim()}
              className="flex items-center gap-2 px-4 py-2 bg-white text-black rounded-lg text-sm font-medium disabled:opacity-40 hover:bg-[#eee] transition-colors"
            >
              <Plus size={14} />
              Přidat
            </button>
          </div>

          {addonSlugs.length > 0 && (
            <div className="space-y-1">
              {addonSlugs.map((slug) => (
                <div key={slug} className="flex items-center gap-2 bg-[#141414] border border-[#2a2a2a] rounded-lg px-3 py-2">
                  <span className="flex-1 text-sm text-white font-mono">{slug}</span>
                  <a
                    href={`https://addons.mozilla.org/addon/${slug}/`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#444] hover:text-white transition-colors"
                  >
                    <ExternalLink size={12} />
                  </a>
                  <button
                    onClick={() => removeSlug(slug)}
                    className="text-[#444] hover:text-red-400 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="border-t border-[#1e1e1e]" />

        {/* GitHub Token */}
        <section className="space-y-4">
          <div>
            <h3 className="text-base font-medium text-white">GitHub Personal Access Token</h3>
            <p className="text-xs text-[#555] mt-1">
              Potřebuje scope <code className="text-[#888]">repo</code> pro přístup k soukromým repozitářům.
            </p>
          </div>
          <div className="flex gap-2">
            <input
              type="password"
              value={ghToken}
              onChange={(e) => setGhToken(e.target.value)}
              placeholder="ghp_..."
              className="flex-1 bg-[#141414] border border-[#2a2a2a] rounded-lg px-3 py-2.5 text-white text-sm placeholder-[#555] focus:outline-none focus:border-[#444] font-mono"
            />
            <button
              onClick={() => setGithubToken(ghToken.trim())}
              className="px-4 py-2 bg-white text-black rounded-lg text-sm font-medium hover:bg-[#eee] transition-colors"
            >
              Uložit
            </button>
          </div>
          {githubToken && (
            <p className="text-xs text-green-500">Token je uložen</p>
          )}
        </section>

        <div className="border-t border-[#1e1e1e]" />

        {/* Sync info */}
        <section className="space-y-2">
          <h3 className="text-base font-medium text-white">Synchronizace</h3>
          <div className="bg-[#141414] border border-[#2a2a2a] rounded-xl p-4 space-y-2">
            <p className="text-sm text-[#666]">
              Data (to-do, timery, nastavení) jsou uložena v <code className="text-[#888]">localStorage</code> prohlížeče.
            </p>
            <p className="text-sm text-[#666]">
              Pro synchronizaci napříč zařízeními nastav Supabase v <code className="text-[#888]">.env</code>:
            </p>
            <pre className="text-xs text-[#888] bg-[#1a1a1a] rounded-lg p-3 overflow-auto">
{`VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...`}
            </pre>
          </div>
        </section>
      </div>
    </div>
  )
}
