import { useCallback, useRef } from 'react'
import { Tldraw } from 'tldraw'
import type { Editor } from '@tldraw/editor'
import 'tldraw/tldraw.css'
import { Image, Video, FileText, Mic } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'

const ACCEPTED_IMAGES = 'image/png,image/jpeg,image/gif,image/svg+xml,image/webp'
const ACCEPTED_VIDEO = 'video/mp4,video/webm,video/ogg'

export function CanvasView() {
  const editorRef = useRef<Editor | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const videoInputRef = useRef<HTMLInputElement>(null)
  const setView = useAppStore((s) => s.setView)

  const handleMount = useCallback((editor: Editor) => {
    editorRef.current = editor
    editor.setCurrentTool('draw')
  }, [])

  const insertFile = useCallback((file: File) => {
    const editor = editorRef.current
    if (!editor) return
    const center = editor.getViewportScreenCenter()
    editor.putExternalContent({
      type: 'files',
      files: [file],
      point: { x: center.x, y: center.y },
    })
  }, [])

  const handleFilePick = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) insertFile(file)
    e.target.value = ''
  }, [insertFile])

  return (
    <div className="flex-1 flex flex-col relative overflow-hidden bg-[#0d0d0d]">
      {/* Floating toolbar */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1 bg-[#141414]/90 backdrop-blur border border-[#2a2a2a] rounded-xl px-2 py-1.5 shadow-2xl">
        <ToolBtn title="Vložit obrázek (PNG, JPG, GIF, SVG)" onClick={() => fileInputRef.current?.click()}>
          <Image size={16} />
        </ToolBtn>
        <ToolBtn title="Vložit video (MP4, WebM)" onClick={() => videoInputRef.current?.click()}>
          <Video size={16} />
        </ToolBtn>
        <div className="w-px h-4 bg-[#2a2a2a] mx-1" />
        <ToolBtn title="Hlasová poznámka" onClick={() => setView('notes')}>
          <Mic size={16} />
        </ToolBtn>
        <ToolBtn title="Textová poznámka" onClick={() => editorRef.current?.setCurrentTool('text')}>
          <FileText size={16} />
        </ToolBtn>
      </div>

      <input ref={fileInputRef} type="file" accept={ACCEPTED_IMAGES} className="hidden" onChange={handleFilePick} />
      <input ref={videoInputRef} type="file" accept={ACCEPTED_VIDEO} className="hidden" onChange={handleFilePick} />

      <div className="flex-1">
        <Tldraw
          onMount={handleMount}
          persistenceKey="canvas-app-main"
          autoFocus
        />
      </div>
    </div>
  )
}

function ToolBtn({ children, onClick, title }: {
  children: React.ReactNode
  onClick: () => void
  title: string
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className="p-1.5 rounded-lg text-[#888] hover:text-white hover:bg-[#222] transition-colors"
    >
      {children}
    </button>
  )
}
