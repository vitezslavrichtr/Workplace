import { useAppStore } from './store/useAppStore'
import { Sidebar } from './components/sidebar/Sidebar'
import { CanvasView } from './components/canvas/CanvasView'
import { DashboardView } from './components/dashboard/DashboardView'
import { TimerView } from './components/timer/TimerView'
import { TodoView } from './components/todo/TodoView'
import { VoiceNotesView } from './components/notes/VoiceNotesView'
import { GitHubView } from './components/github/GitHubView'
import { SettingsView } from './components/SettingsView'

export default function App() {
  const view = useAppStore((s) => s.view)

  return (
    <div className="flex h-screen w-screen bg-[#0d0d0d] overflow-hidden text-white">
      <Sidebar />
      <main className="flex flex-col flex-1 min-w-0">
        {view === 'canvas' && <CanvasView />}
        {view === 'dashboard' && <DashboardView />}
        {view === 'timer' && <TimerView />}
        {view === 'todo' && <TodoView />}
        {view === 'notes' && <VoiceNotesView />}
        {view === 'github' && <GitHubView />}
        {view === 'settings' && <SettingsView />}
      </main>
    </div>
  )
}
