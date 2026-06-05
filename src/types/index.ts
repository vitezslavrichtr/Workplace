export interface Todo {
  id: string
  text: string
  done: boolean
  project?: string
  createdAt: string
}

export interface TimerSession {
  id: string
  startTime: number
  endTime?: number
  pauses: { start: number; end?: number }[]
  label: string
}

export interface VoiceNote {
  id: string
  title: string
  blob?: Blob
  url?: string
  duration: number
  createdAt: string
}

export interface GitHubRepo {
  id: number
  name: string
  full_name: string
  private: boolean
  description: string
  html_url: string
  updated_at: string
  language: string
  stargazers_count: number
  forks_count: number
}

export interface FirefoxAddonStats {
  addon_id: string
  name: string
  daily_downloads: { date: string; count: number }[]
  weekly_downloads: number
  total_downloads: number
  average_daily_users: number
  ratings: { average: number; count: number }
  previews: { date: string; count: number }[]
}

export interface AppView {
  id: 'canvas' | 'dashboard' | 'timer' | 'todo' | 'notes' | 'github' | 'settings'
  label: string
  icon: string
}
