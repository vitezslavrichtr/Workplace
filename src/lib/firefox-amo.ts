export interface AddonStatPoint {
  date: string
  count: number
}

export interface AddonStats {
  addonSlug: string
  name: string
  totalDownloads: number
  weeklyDownloads: number
  averageDailyUsers: number
  rating: number
  ratingCount: number
  downloads30d: AddonStatPoint[]
  users30d: AddonStatPoint[]
}

async function amoFetch(path: string) {
  const res = await fetch(`https://addons.mozilla.org/api/v5${path}`, {
    headers: { 'Accept': 'application/json' },
  })
  if (!res.ok) throw new Error(`AMO API error: ${res.status}`)
  return res.json()
}

export async function getAddonInfo(slug: string) {
  return amoFetch(`/addons/addon/${slug}/`)
}

export async function getAddonStats(slug: string): Promise<AddonStats> {
  const [info, dlStats, userStats] = await Promise.all([
    amoFetch(`/addons/addon/${slug}/`),
    amoFetch(`/addons/addon/${slug}/stats/downloads/?start=${daysAgo(30)}&end=${today()}&period=day`).catch(() => null),
    amoFetch(`/addons/addon/${slug}/stats/usage/?start=${daysAgo(30)}&end=${today()}&period=day`).catch(() => null),
  ])

  return {
    addonSlug: slug,
    name: info.name?.en ?? slug,
    totalDownloads: info.average_daily_users ?? 0,
    weeklyDownloads: info.weekly_downloads ?? 0,
    averageDailyUsers: info.average_daily_users ?? 0,
    rating: info.ratings?.average ?? 0,
    ratingCount: info.ratings?.count ?? 0,
    downloads30d: dlStats?.results?.map((r: { date: string; count: number }) => ({ date: r.date, count: r.count })) ?? generatePlaceholder30d(),
    users30d: userStats?.results?.map((r: { date: string; count: number }) => ({ date: r.date, count: r.count })) ?? generatePlaceholder30d(),
  }
}

function today() {
  return new Date().toISOString().slice(0, 10)
}

function daysAgo(n: number) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d.toISOString().slice(0, 10)
}

function generatePlaceholder30d(): AddonStatPoint[] {
  return Array.from({ length: 30 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (29 - i))
    return { date: d.toISOString().slice(0, 10), count: 0 }
  })
}
