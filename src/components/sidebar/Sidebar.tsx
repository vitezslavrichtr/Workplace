import { useAppStore } from '../../store/useAppStore'
import {
  PenLine, LayoutDashboard, Timer, CheckSquare, Mic, GitBranch, Settings,
  ChevronLeft, ChevronRight,
} from 'lucide-react'

const NAV = [
  { id: 'canvas', label: 'Canvas', icon: PenLine },
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'timer', label: 'Timer', icon: Timer },
  { id: 'todo', label: 'To-Do', icon: CheckSquare },
  { id: 'notes', label: 'Voice Notes', icon: Mic },
  { id: 'github', label: 'GitHub', icon: GitBranch },
  { id: 'settings', label: 'Settings', icon: Settings },
] as const

export function Sidebar() {
  const { view, setView, sidebarCollapsed, setSidebarCollapsed, currentTimer } = useAppStore()

  return (
    <aside
      className={`flex flex-col bg-[#141414] border-r border-[#2a2a2a] transition-all duration-200 ${
        sidebarCollapsed ? 'w-14' : 'w-52'
      }`}
    >
      <div className="flex items-center justify-between px-3 py-4 border-b border-[#2a2a2a]">
        {!sidebarCollapsed && (
          <span className="text-sm font-semibold text-white tracking-tight">Workspace</span>
        )}
        <button
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="ml-auto text-[#666] hover:text-white transition-colors p-1 rounded"
        >
          {sidebarCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      <nav className="flex-1 py-2 space-y-0.5 px-2">
        {NAV.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setView(id as typeof view)}
            className={`w-full flex items-center gap-3 px-2 py-2 rounded-md text-sm transition-colors group ${
              view === id
                ? 'bg-[#1e1e1e] text-white'
                : 'text-[#888] hover:text-white hover:bg-[#1a1a1a]'
            }`}
            title={sidebarCollapsed ? label : undefined}
          >
            <span className="relative flex-shrink-0">
              <Icon size={18} />
              {id === 'timer' && currentTimer && (
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              )}
            </span>
            {!sidebarCollapsed && <span className="truncate">{label}</span>}
          </button>
        ))}
      </nav>

      {!sidebarCollapsed && (
        <div className="px-3 py-3 border-t border-[#2a2a2a]">
          <p className="text-[10px] text-[#444] truncate">Vítězslav Richtr</p>
          <p className="text-[10px] text-[#333]">Personal workspace</p>
        </div>
      )}
    </aside>
  )
}
