import { useState } from 'react'
import { Plus, Trash2, Check, Clock } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import { format } from 'date-fns'
import { cs } from 'date-fns/locale'

export function TodoView() {
  const { todos, addTodo, toggleTodo, deleteTodo, startTimer, currentTimer } = useAppStore()
  const [text, setText] = useState('')
  const [project, setProject] = useState('')
  const [filterDone, setFilterDone] = useState(false)

  const filtered = todos.filter((t) => filterDone ? true : !t.done)
  const projects = [...new Set(todos.map((t) => t.project).filter(Boolean))]

  function handleAdd() {
    if (!text.trim()) return
    addTodo(text.trim(), project.trim() || undefined)
    setText('')
  }

  return (
    <div className="flex-1 overflow-auto p-6 bg-[#0d0d0d]">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-white">To-Do List</h2>
          <button
            onClick={() => setFilterDone(!filterDone)}
            className={`text-xs px-3 py-1.5 rounded-lg transition-colors ${
              filterDone ? 'bg-white text-black' : 'text-[#666] hover:text-white border border-[#2a2a2a]'
            }`}
          >
            {filterDone ? 'Vše' : 'Jen aktivní'}
          </button>
        </div>

        {/* Add new */}
        <div className="bg-[#141414] border border-[#2a2a2a] rounded-2xl p-4 space-y-3">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            placeholder="Přidat úkol..."
            className="w-full bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg px-3 py-2.5 text-white text-sm placeholder-[#555] focus:outline-none focus:border-[#444]"
          />
          <div className="flex gap-2">
            <input
              value={project}
              onChange={(e) => setProject(e.target.value)}
              placeholder="Projekt (volitelné)"
              list="projects-list"
              className="flex-1 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg px-3 py-2 text-white text-sm placeholder-[#555] focus:outline-none focus:border-[#444]"
            />
            <datalist id="projects-list">
              {projects.map((p) => <option key={p} value={p ?? ''} />)}
            </datalist>
            <button
              onClick={handleAdd}
              disabled={!text.trim()}
              className="flex items-center gap-2 px-4 py-2 bg-white text-black rounded-lg text-sm font-medium disabled:opacity-40 hover:bg-[#eee] transition-colors"
            >
              <Plus size={14} />
              Přidat
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="flex gap-4 text-sm">
          <span className="text-[#666]">{todos.filter((t) => !t.done).length} aktivních</span>
          <span className="text-[#444]">{todos.filter((t) => t.done).length} hotových</span>
        </div>

        {/* Todo list */}
        <div className="space-y-2">
          {filtered.length === 0 && (
            <p className="text-[#555] text-sm text-center py-8">Žádné úkoly</p>
          )}
          {filtered.map((todo) => (
            <div
              key={todo.id}
              className={`bg-[#141414] border rounded-xl px-4 py-3 flex items-center gap-3 group transition-colors ${
                todo.done ? 'border-[#1e1e1e] opacity-50' : 'border-[#2a2a2a]'
              }`}
            >
              <button
                onClick={() => toggleTodo(todo.id)}
                className={`flex-shrink-0 w-5 h-5 rounded-md border-2 flex items-center justify-center transition-colors ${
                  todo.done
                    ? 'bg-white border-white text-black'
                    : 'border-[#444] hover:border-white'
                }`}
              >
                {todo.done && <Check size={12} strokeWidth={3} />}
              </button>
              <div className="flex-1 min-w-0">
                <p className={`text-sm ${todo.done ? 'line-through text-[#555]' : 'text-white'}`}>
                  {todo.text}
                </p>
                <div className="flex items-center gap-2 mt-0.5">
                  {todo.project && (
                    <span className="text-xs text-[#666] bg-[#1a1a1a] px-2 py-0.5 rounded-full">
                      {todo.project}
                    </span>
                  )}
                  <span className="text-[10px] text-[#444]">
                    {format(new Date(todo.createdAt), 'd. M.', { locale: cs })}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                {!todo.done && !currentTimer && (
                  <button
                    onClick={() => startTimer(todo.text)}
                    title="Spustit timer"
                    className="p-1.5 text-[#666] hover:text-green-400 transition-colors"
                  >
                    <Clock size={14} />
                  </button>
                )}
                <button
                  onClick={() => deleteTodo(todo.id)}
                  className="p-1.5 text-[#666] hover:text-red-400 transition-colors"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
