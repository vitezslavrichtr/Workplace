import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Todo, TimerSession, VoiceNote } from '../types'

interface AppState {
  view: 'canvas' | 'dashboard' | 'timer' | 'todo' | 'notes' | 'github' | 'settings'
  todos: Todo[]
  voiceNotes: VoiceNote[]
  currentTimer: TimerSession | null
  pastTimers: TimerSession[]
  githubToken: string
  addonSlugs: string[]
  sidebarCollapsed: boolean
  setView: (v: AppState['view']) => void
  addTodo: (text: string, project?: string) => void
  toggleTodo: (id: string) => void
  deleteTodo: (id: string) => void
  startTimer: (label: string) => void
  pauseTimer: () => void
  resumeTimer: () => void
  stopTimer: () => void
  addVoiceNote: (note: VoiceNote) => void
  deleteVoiceNote: (id: string) => void
  setGithubToken: (token: string) => void
  setAddonSlugs: (slugs: string[]) => void
  setSidebarCollapsed: (v: boolean) => void
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      view: 'canvas',
      todos: [],
      voiceNotes: [],
      currentTimer: null,
      pastTimers: [],
      githubToken: '',
      addonSlugs: [],
      sidebarCollapsed: false,

      setView: (view) => set({ view }),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),

      addTodo: (text, project) => set((s) => ({
        todos: [...s.todos, {
          id: crypto.randomUUID(),
          text,
          done: false,
          project,
          createdAt: new Date().toISOString(),
        }],
      })),

      toggleTodo: (id) => set((s) => ({
        todos: s.todos.map((t) => t.id === id ? { ...t, done: !t.done } : t),
      })),

      deleteTodo: (id) => set((s) => ({
        todos: s.todos.filter((t) => t.id !== id),
      })),

      startTimer: (label) => set({
        currentTimer: {
          id: crypto.randomUUID(),
          startTime: Date.now(),
          pauses: [],
          label,
        },
      }),

      pauseTimer: () => set((s) => {
        if (!s.currentTimer) return s
        const pauses = [...s.currentTimer.pauses, { start: Date.now() }]
        return { currentTimer: { ...s.currentTimer, pauses } }
      }),

      resumeTimer: () => set((s) => {
        if (!s.currentTimer) return s
        const pauses = s.currentTimer.pauses.map((p, i) =>
          i === s.currentTimer!.pauses.length - 1 && !p.end
            ? { ...p, end: Date.now() }
            : p
        )
        return { currentTimer: { ...s.currentTimer, pauses } }
      }),

      stopTimer: () => {
        const { currentTimer, pastTimers } = get()
        if (!currentTimer) return
        const ended = { ...currentTimer, endTime: Date.now() }
        set({ currentTimer: null, pastTimers: [ended, ...pastTimers].slice(0, 100) })
      },

      addVoiceNote: (note) => set((s) => ({
        voiceNotes: [note, ...s.voiceNotes],
      })),

      deleteVoiceNote: (id) => set((s) => ({
        voiceNotes: s.voiceNotes.filter((n) => n.id !== id),
      })),

      setGithubToken: (githubToken) => set({ githubToken }),
      setAddonSlugs: (addonSlugs) => set({ addonSlugs }),
    }),
    {
      name: 'canvas-app-store',
      partialize: (s) => ({
        todos: s.todos,
        pastTimers: s.pastTimers,
        githubToken: s.githubToken,
        addonSlugs: s.addonSlugs,
        sidebarCollapsed: s.sidebarCollapsed,
        voiceNotes: s.voiceNotes.map((n) => ({ ...n, blob: undefined })),
      }),
    },
  ),
)
