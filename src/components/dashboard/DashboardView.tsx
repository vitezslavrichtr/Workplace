import { useState, useEffect } from 'react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { RefreshCw, AlertCircle, Download, Users, Star, Eye } from 'lucide-react'
import { getAddonStats, type AddonStats } from '../../lib/firefox-amo'
import { useAppStore } from '../../store/useAppStore'

export function DashboardView() {
  const { addonSlugs } = useAppStore()
  const [stats, setStats] = useState<AddonStats[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null)

  async function fetchStats() {
    if (addonSlugs.length === 0) return
    setLoading(true)
    setError(null)
    try {
      const results = await Promise.all(addonSlugs.map((slug) => getAddonStats(slug)))
      setStats(results)
      if (!selectedSlug) setSelectedSlug(results[0]?.addonSlug ?? null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Nepodařilo se načíst statistiky')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchStats() }, [addonSlugs])

  const current = stats.find((s) => s.addonSlug === selectedSlug) ?? stats[0]

  if (addonSlugs.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#0d0d0d]">
        <div className="text-center space-y-2">
          <p className="text-[#666] text-sm">Žádné rozšíření nakonfigurováno</p>
          <p className="text-[#444] text-xs">Přidej slug rozšíření v Nastaveních</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-auto p-6 bg-[#0d0d0d]">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-white">Firefox Extension Dashboard</h2>
          <button
            onClick={fetchStats}
            disabled={loading}
            className="flex items-center gap-2 text-sm text-[#666] hover:text-white transition-colors"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Obnovit
          </button>
        </div>

        {error && (
          <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl px-4 py-3 text-sm">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        {/* Addon selector */}
        {stats.length > 1 && (
          <div className="flex gap-2">
            {stats.map((s) => (
              <button
                key={s.addonSlug}
                onClick={() => setSelectedSlug(s.addonSlug)}
                className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                  selectedSlug === s.addonSlug
                    ? 'bg-white text-black'
                    : 'text-[#666] border border-[#2a2a2a] hover:text-white'
                }`}
              >
                {s.name}
              </button>
            ))}
          </div>
        )}

        {current && (
          <>
            {/* Stat cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard
                label="Celkem stažení"
                value={current.totalDownloads.toLocaleString('cs')}
                icon={<Download size={16} />}
                color="blue"
              />
              <StatCard
                label="Denní uživatelé"
                value={current.averageDailyUsers.toLocaleString('cs')}
                icon={<Users size={16} />}
                color="green"
              />
              <StatCard
                label="Hodnocení"
                value={current.rating ? current.rating.toFixed(1) : '—'}
                sub={current.ratingCount ? `${current.ratingCount} hodnocení` : undefined}
                icon={<Star size={16} />}
                color="yellow"
              />
              <StatCard
                label="Stažení tento týden"
                value={current.weeklyDownloads.toLocaleString('cs')}
                icon={<Eye size={16} />}
                color="purple"
              />
            </div>

            {/* Downloads chart */}
            <div className="bg-[#141414] border border-[#2a2a2a] rounded-2xl p-5 space-y-4">
              <p className="text-sm text-[#888] font-medium">Stažení — posledních 30 dní</p>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={current.downloads30d} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e1e1e" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 10, fill: '#555' }}
                    tickFormatter={(v) => v.slice(5)}
                    interval={4}
                  />
                  <YAxis tick={{ fontSize: 10, fill: '#555' }} />
                  <Tooltip
                    contentStyle={{ background: '#141414', border: '1px solid #2a2a2a', borderRadius: 8 }}
                    labelStyle={{ color: '#888', fontSize: 12 }}
                    itemStyle={{ color: '#fff', fontSize: 12 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="count"
                    stroke="#60a5fa"
                    strokeWidth={2}
                    dot={false}
                    name="Stažení"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Users chart */}
            <div className="bg-[#141414] border border-[#2a2a2a] rounded-2xl p-5 space-y-4">
              <p className="text-sm text-[#888] font-medium">Aktivní uživatelé — posledních 30 dní</p>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={current.users30d} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e1e1e" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 10, fill: '#555' }}
                    tickFormatter={(v) => v.slice(5)}
                    interval={4}
                  />
                  <YAxis tick={{ fontSize: 10, fill: '#555' }} />
                  <Tooltip
                    contentStyle={{ background: '#141414', border: '1px solid #2a2a2a', borderRadius: 8 }}
                    labelStyle={{ color: '#888', fontSize: 12 }}
                    itemStyle={{ color: '#fff', fontSize: 12 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="count"
                    stroke="#4ade80"
                    strokeWidth={2}
                    dot={false}
                    name="Uživatelé"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function StatCard({ label, value, sub, icon, color }: {
  label: string
  value: string
  sub?: string
  icon: React.ReactNode
  color: 'blue' | 'green' | 'yellow' | 'purple'
}) {
  const colors = {
    blue: 'text-blue-400 bg-blue-500/10',
    green: 'text-green-400 bg-green-500/10',
    yellow: 'text-yellow-400 bg-yellow-500/10',
    purple: 'text-purple-400 bg-purple-500/10',
  }
  return (
    <div className="bg-[#141414] border border-[#2a2a2a] rounded-xl p-4 space-y-3">
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${colors[color]}`}>
        {icon}
      </div>
      <div>
        <p className="text-2xl font-bold text-white">{value}</p>
        <p className="text-xs text-[#666] mt-0.5">{label}</p>
        {sub && <p className="text-xs text-[#444] mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}
