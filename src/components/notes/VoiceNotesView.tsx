import { useState, useRef, useEffect } from 'react'
import { Mic, Play, Pause, Trash2, Square } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import { format } from 'date-fns'
import { cs } from 'date-fns/locale'

type RecordingState = 'idle' | 'recording' | 'paused'

export function VoiceNotesView() {
  const { voiceNotes, addVoiceNote, deleteVoiceNote } = useAppStore()
  const [recState, setRecState] = useState<RecordingState>('idle')
  const [recSeconds, setRecSeconds] = useState(0)
  const [title, setTitle] = useState('')
  const [audioBlobs, setAudioBlobs] = useState<Map<string, string>>(new Map())
  const [playingId, setPlayingId] = useState<string | null>(null)

  const mediaRecorder = useRef<MediaRecorder | null>(null)
  const chunks = useRef<BlobPart[]>([])
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => () => {
    timerRef.current && clearInterval(timerRef.current)
    audioRef.current?.pause()
  }, [])

  async function startRecording() {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    const mr = new MediaRecorder(stream)
    chunks.current = []
    mr.ondataavailable = (e) => { if (e.data.size > 0) chunks.current.push(e.data) }
    mr.onstop = () => {
      stream.getTracks().forEach((t) => t.stop())
      const blob = new Blob(chunks.current, { type: 'audio/webm' })
      const url = URL.createObjectURL(blob)
      const id = crypto.randomUUID()
      setAudioBlobs((prev) => new Map(prev).set(id, url))
      addVoiceNote({
        id,
        title: title.trim() || `Poznámka ${format(new Date(), 'd. M. HH:mm', { locale: cs })}`,
        duration: recSeconds,
        createdAt: new Date().toISOString(),
      })
      setTitle('')
      setRecSeconds(0)
    }
    mr.start(250)
    mediaRecorder.current = mr
    timerRef.current = setInterval(() => setRecSeconds((s) => s + 1), 1000)
    setRecState('recording')
  }

  function stopRecording() {
    mediaRecorder.current?.stop()
    timerRef.current && clearInterval(timerRef.current)
    setRecState('idle')
  }

  function pauseRecording() {
    if (recState === 'recording') {
      mediaRecorder.current?.pause()
      timerRef.current && clearInterval(timerRef.current)
      setRecState('paused')
    } else {
      mediaRecorder.current?.resume()
      timerRef.current = setInterval(() => setRecSeconds((s) => s + 1), 1000)
      setRecState('recording')
    }
  }

  function playNote(id: string, url: string) {
    if (playingId === id) {
      audioRef.current?.pause()
      setPlayingId(null)
      return
    }
    audioRef.current?.pause()
    const audio = new Audio(url)
    audio.onended = () => setPlayingId(null)
    audio.play()
    audioRef.current = audio
    setPlayingId(id)
  }

  function fmtSec(s: number) {
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
  }

  return (
    <div className="flex-1 overflow-auto p-6 bg-[#0d0d0d]">
      <div className="max-w-2xl mx-auto space-y-6">
        <h2 className="text-xl font-semibold text-white">Voice Notes</h2>

        {/* Recorder */}
        <div className="bg-[#141414] border border-[#2a2a2a] rounded-2xl p-6 space-y-4">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Název poznámky (volitelné)"
            disabled={recState !== 'idle'}
            className="w-full bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg px-3 py-2.5 text-white text-sm placeholder-[#555] focus:outline-none focus:border-[#444] disabled:opacity-50"
          />

          {recState !== 'idle' && (
            <div className="flex items-center justify-center gap-3">
              <span className={`w-2.5 h-2.5 rounded-full ${recState === 'recording' ? 'bg-red-500 animate-pulse' : 'bg-yellow-500'}`} />
              <span className="text-white font-mono text-2xl tabular-nums">{fmtSec(recSeconds)}</span>
            </div>
          )}

          <div className="flex justify-center gap-3">
            {recState === 'idle' ? (
              <button
                onClick={startRecording}
                className="flex items-center gap-2 px-6 py-3 bg-red-500 hover:bg-red-600 text-white rounded-xl font-medium transition-colors"
              >
                <Mic size={18} /> Nahrát
              </button>
            ) : (
              <>
                <button
                  onClick={pauseRecording}
                  className="flex items-center gap-2 px-4 py-2.5 bg-[#1e1e1e] hover:bg-[#252525] text-white rounded-xl transition-colors"
                >
                  {recState === 'recording' ? <Pause size={16} /> : <Play size={16} />}
                  {recState === 'recording' ? 'Pauza' : 'Pokračovat'}
                </button>
                <button
                  onClick={stopRecording}
                  className="flex items-center gap-2 px-4 py-2.5 bg-white text-black rounded-xl font-medium transition-colors hover:bg-[#eee]"
                >
                  <Square size={16} /> Uložit
                </button>
              </>
            )}
          </div>
        </div>

        {/* Notes list */}
        <div className="space-y-2">
          {voiceNotes.length === 0 && (
            <p className="text-[#555] text-sm text-center py-8">Žádné hlasové poznámky</p>
          )}
          {voiceNotes.map((note) => {
            const url = audioBlobs.get(note.id)
            return (
              <div key={note.id} className="bg-[#141414] border border-[#2a2a2a] rounded-xl px-4 py-3 flex items-center gap-3 group">
                <button
                  onClick={() => url && playNote(note.id, url)}
                  disabled={!url}
                  className={`flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                    url
                      ? 'bg-[#1e1e1e] hover:bg-[#252525] text-white'
                      : 'bg-[#111] text-[#444] cursor-not-allowed'
                  }`}
                >
                  {playingId === note.id ? <Pause size={16} /> : <Play size={16} />}
                </button>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white truncate">{note.title}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs text-[#555] font-mono">{fmtSec(note.duration)}</span>
                    <span className="text-[10px] text-[#444]">
                      {format(new Date(note.createdAt), 'd. M. HH:mm', { locale: cs })}
                    </span>
                    {!url && <span className="text-[10px] text-[#444] italic">jen v paměti relace</span>}
                  </div>
                </div>
                <button
                  onClick={() => {
                    if (playingId === note.id) { audioRef.current?.pause(); setPlayingId(null) }
                    deleteVoiceNote(note.id)
                  }}
                  className="opacity-0 group-hover:opacity-100 p-1.5 text-[#666] hover:text-red-400 transition-all"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
