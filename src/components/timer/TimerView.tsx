import { useState, useEffect } from 'react'
import { Play, Pause, Square } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import { format } from 'date-fns'
import { cs } from 'date-fns/locale'

function calcElapsed(session: { startTime: number; endTime?: number; pauses: { start: number; end?: number }[] }) {
  const end = session.endTime ?? Date.now()
  const totalMs = end - session.startTime
  const pausedMs = session.pauses.reduce((acc, p) => acc + ((p.end ?? Date.now()) - p.start), 0)
  return Math.max(0, totalMs - pausedMs)
}

function isPaused(session: { pauses: { start: number; end?: number }[] }) {
  const last = session.pauses[session.pauses.length - 1]
  return !!last && !last.end
}

function formatMs(ms: number) {
  const s = Math.floor(ms / 1000)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}

export function TimerView() {
  const { currentTimer, pastTimers, startTimer, pauseTimer, resumeTimer, stopTimer } = useAppStore()
  const [elapsed, setElapsed] = useState(0)
  const [newLabel, setNewLabel] = useState('')

  useEffect(() => {
    if (!currentTimer) { setElapsed(0); return }
    const interval = setInterval(() => setElapsed(calcElapsed(currentTimer)), 250)
    return () => clearInterval(interval)
  }, [currentTimer])

  const paused = currentTimer ? isPaused(currentTimer) : false

  function handleStart() {
    if (!newLabel.trim()) return
    startTimer(newLabel.trim())
    setNewLabel('')
  }

  return (
    <div className="flex-1 overflow-auto p-6 bg-[#0d0d0d]">
      <div className="max-w-2xl mx-auto space-y-6">
        <h2 className="text-xl font-semibold text-white">Time Tracker</h2>

        {/* Active timer */}
        {currentTimer ? (
          <div className="bg-[#141414] border border-[#2a2a2a] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[#888] text-sm">Aktuální úkol</span>
              {paused && (
                <span className="px-2 py-0.5 bg-yellow-500/10 text-yellow-400 text-xs rounded-full">Pauza</span>
              )}
              {!paused && (
                <span className="px-2 py-0.5 bg-green-500/10 text-green-400 text-xs rounded-full flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" /> Běží
                </span>
              )}
            </div>
            <p className="text-white font-medium">{currentTimer.label}</p>
            <div className="text-5xl font-mono font-bold text-white tabular-nums">
              {formatMs(elapsed)}
            </div>
            {currentTimer.pauses.length > 0 && (
              <p className="text-[#555] text-xs">{currentTimer.pauses.length} pauza(y)</p>
            )}
            <div className="flex gap-2">
              <button
                onClick={paused ? resumeTimer : pauseTimer}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-[#1e1e1e] hover:bg-[#252525] text-white rounded-lg transition-colors"
              >
                {paused ? <Play size={16} /> : <Pause size={16} />}
                {paused ? 'Pokračovat' : 'Pauza'}
              </button>
              <button
                onClick={stopTimer}
                className="flex items-center justify-center gap-2 px-4 py-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors"
              >
                <Square size={16} />
                Stop
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-[#141414] border border-[#2a2a2a] rounded-2xl p-6 space-y-3">
            <p className="text-[#888] text-sm">Nový timer</p>
            <div className="flex gap-2">
              <input
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleStart()}
                placeholder="Na čem pracuješ?"
                className="flex-1 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg px-3 py-2 text-white text-sm placeholder-[#555] focus:outline-none focus:border-[#444]"
              />
              <button
                onClick={handleStart}
                disabled={!newLabel.trim()}
                className="flex items-center gap-2 px-4 py-2 bg-white text-black rounded-lg text-sm font-medium disabled:opacity-40 hover:bg-[#eee] transition-colors"
              >
                <Play size={14} />
                Start
              </button>
            </div>
          </div>
        )}

        {/* History */}
        {pastTimers.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-sm text-[#666] font-medium">Historie</h3>
            <div className="space-y-1">
              {pastTimers.map((s) => (
                <div key={s.id} className="bg-[#141414] border border-[#2a2a2a] rounded-xl px-4 py-3 flex items-center justify-between">
                  <div>
                    <p className="text-white text-sm">{s.label}</p>
                    <p className="text-[#555] text-xs mt-0.5">
                      {format(s.startTime, 'd. M. yyyy HH:mm', { locale: cs })}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[#888] font-mono text-sm">{formatMs(calcElapsed(s))}</p>
                    {s.pauses.length > 0 && (
                      <p className="text-[#444] text-xs">{s.pauses.length}× pauza</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
