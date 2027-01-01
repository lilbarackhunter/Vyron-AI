import { useState } from 'react'
import {
  CalendarClock, CheckCircle2, ChevronDown, ChevronLeft, ChevronUp, Circle,
  ListTodo, Loader2, Pencil, Plus, Search, Trash2, X,
} from 'lucide-react'
import { PRIORITY_LABELS, STATUS_LABELS, toDateTimeLocal } from './tasks.js'

const dueFormat = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

const filterOptions = [
  { id: 'all', label: 'All' },
  { id: 'open', label: 'Open' },
  { id: 'in_progress', label: 'In progress' },
  { id: 'completed', label: 'Completed' },
]

function emptyDraft() {
  return { title: '', notes: '', priority: '2', status: 'open', dueAt: '' }
}

function draftFromTask(task) {
  return {
    title: task.title || '',
    notes: task.notes || '',
    priority: String(task.priority ?? 2),
    status: task.status || 'open',
    dueAt: toDateTimeLocal(task.due_at),
  }
}

function formatDue(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.valueOf())) return ''
  return dueFormat.format(date)
}

function isOverdue(task) {
  if (!task.due_at || task.status === 'completed') return false
  const date = new Date(task.due_at)
  return !Number.isNaN(date.valueOf()) && date.valueOf() < Date.now()
}

function TaskItem({ task, busy, online, onToggle, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [draft, setDraft] = useState(() => draftFromTask(task))
  const [localError, setLocalError] = useState('')
  const completed = task.status === 'completed'
  const overdue = isOverdue(task)
  const disabled = !online || busy

  function startEdit() {
    setDraft(draftFromTask(task))
    setLocalError('')
    setConfirmDelete(false)
    setEditing(true)
  }

  function cancelEdit() {
    setEditing(false)
    setLocalError('')
  }

  async function saveEdit(event) {
    event.preventDefault()
    if (disabled) return
    setLocalError('')
    const result = await onUpdate(task, draft)
    if (!result.ok) {
      setLocalError(result.error)
      return
    }
    setEditing(false)
  }

  async function confirmRemove() {
    if (disabled) return
    const result = await onDelete(task.id)
    if (result.ok) setConfirmDelete(false)
  }

  function handleKeyDown(event) {
    if (event.key === 'Escape') {
      if (editing) cancelEdit()
      else if (confirmDelete) setConfirmDelete(false)
    }
  }

  if (editing) {
    return (
      <li className="task-card task-card-editing" onKeyDown={handleKeyDown}>
        <form className="task-edit-form" onSubmit={saveEdit}>
          {localError && <p className="task-inline-error" role="alert">{localError}</p>}
          <label className="task-field">
            <span>Title</span>
            <input
              type="text"
              value={draft.title}
              maxLength={300}
              required
              autoFocus
              disabled={disabled}
              onChange={(event) => setDraft((prev) => ({ ...prev, title: event.target.value }))}
            />
          </label>
          <label className="task-field">
            <span>Notes (optional)</span>
            <textarea
              rows={3}
              value={draft.notes}
              disabled={disabled}
              placeholder="Add context or next steps"
              onChange={(event) => setDraft((prev) => ({ ...prev, notes: event.target.value }))}
            />
          </label>
          <div className="task-meta-grid">
            <label className="task-field">
              <span>Status</span>
              <select
                value={draft.status}
                disabled={disabled}
                onChange={(event) => setDraft((prev) => ({ ...prev, status: event.target.value }))}
              >
                <option value="open">Open</option>
                <option value="in_progress">In progress</option>
                <option value="completed">Completed</option>
              </select>
            </label>
            <label className="task-field">
              <span>Priority</span>
              <select
                value={draft.priority}
                disabled={disabled}
                onChange={(event) => setDraft((prev) => ({ ...prev, priority: event.target.value }))}
              >
                <option value="1">High</option>
                <option value="2">Normal</option>
                <option value="3">Low</option>
              </select>
            </label>
            <label className="task-field task-field-due">
              <span>Due date (optional)</span>
              <input
                type="datetime-local"
                value={draft.dueAt}
                disabled={disabled}
                onChange={(event) => setDraft((prev) => ({ ...prev, dueAt: event.target.value }))}
              />
            </label>
          </div>
          <div className="task-edit-actions">
            <button className="control-button" type="button" disabled={busy} onClick={cancelEdit}>
              <X size={15} aria-hidden="true" /> Cancel
            </button>
            <button className="task-primary-btn" type="submit" disabled={disabled}>
              {busy && <Loader2 className="auth-spinner" size={15} aria-hidden="true" />}
              Save changes
            </button>
          </div>
        </form>
      </li>
    )
  }

  return (
    <li className={`task-card${completed ? ' is-completed' : ''}`} onKeyDown={handleKeyDown}>
      <button
        type="button"
        className="task-toggle"
        disabled={disabled}
        aria-pressed={completed}
        aria-label={completed ? `Mark "${task.title}" as open` : `Mark "${task.title}" as completed`}
        onClick={() => void onToggle(task)}
      >
        {busy ? (
          <Loader2 className="auth-spinner" size={20} aria-hidden="true" />
        ) : completed ? (
          <CheckCircle2 size={20} aria-hidden="true" />
        ) : (
          <Circle size={20} aria-hidden="true" />
        )}
      </button>

      <div className="task-body">
        <div className="task-title-row">
          <span className="task-title">{task.title}</span>
        </div>
        {task.notes && <p className="task-notes">{task.notes}</p>}
        <div className="task-badges">
          <span className={`task-badge status-${task.status}`}>
            {STATUS_LABELS[task.status] || 'Open'}
          </span>
          <span className={`task-badge priority-${task.priority}`}>
            {PRIORITY_LABELS[task.priority] || 'Normal'} priority
          </span>
          {task.due_at && (
            <span className={`task-badge task-due${overdue ? ' is-overdue' : ''}`}>
              <CalendarClock size={12} aria-hidden="true" />
              {overdue ? 'Overdue · ' : ''}
              {formatDue(task.due_at)}
            </span>
          )}
        </div>
      </div>

      <div className="task-actions">
        {confirmDelete ? (
          <div className="task-confirm-delete" role="group" aria-label={`Confirm deleting ${task.title}`}>
            <button
              type="button"
              className="task-danger-btn"
              disabled={disabled}
              onClick={() => void confirmRemove()}
            >
              Delete
            </button>
            <button
              type="button"
              className="control-button task-compact-btn"
              disabled={busy}
              onClick={() => setConfirmDelete(false)}
            >
              Cancel
            </button>
          </div>
        ) : (
          <>
            <button
              type="button"
              className="icon-button task-action-btn"
              disabled={disabled}
              aria-label={`Edit "${task.title}"`}
              onClick={startEdit}
            >
              <Pencil size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="icon-button task-action-btn task-delete-icon"
              disabled={disabled}
              aria-label={`Delete "${task.title}"`}
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 size={16} aria-hidden="true" />
            </button>
          </>
        )}
      </div>
    </li>
  )
}

export default function TasksPage({ tasks, online }) {
  const [draft, setDraft] = useState(emptyDraft)
  const [showDetails, setShowDetails] = useState(false)
  const [formError, setFormError] = useState('')
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')

  const trimmedQuery = query.trim().toLowerCase()
  const filteredTasks = tasks.items.filter((task) => {
    if (filter !== 'all' && task.status !== filter) return false
    if (!trimmedQuery) return true
    const inTitle = (task.title || '').toLowerCase().includes(trimmedQuery)
    const inNotes = (task.notes || '').toLowerCase().includes(trimmedQuery)
    return inTitle || inNotes
  })

  async function handleCreate(event) {
    event.preventDefault()
    if (!online || tasks.creating) return
    setFormError('')
    const result = await tasks.createTask(draft)
    if (!result.ok) {
      setFormError(result.error)
      return
    }
    setDraft(emptyDraft())
    setShowDetails(false)
  }

  return (
    <div className="subpage tasks-page">
      <a className="back-link" href="#chat"><ChevronLeft size={17} aria-hidden="true" /> Back to chat</a>
      <div className="tasks-header">
        <div>
          <h1>Tasks</h1>
          <p>Capture, track, and complete your work. Synced privately to your account.</p>
        </div>
        <div className="tasks-summary" aria-label="Task counts">
          <span><strong>{tasks.counts.open}</strong> open</span>
          <span><strong>{tasks.counts.in_progress}</strong> in progress</span>
          <span><strong>{tasks.counts.completed}</strong> done</span>
        </div>
      </div>

      {!online && (
        <p className="page-message tasks-offline" role="status">
          You’re offline. Reconnect to load or save tasks.
        </p>
      )}
      {tasks.error && (
        <p className="task-inline-error tasks-banner" role="alert">
          <span>{tasks.error}</span>
          {online && (
            <button className="text-action" type="button" onClick={() => void tasks.refreshTasks()}>
              Retry
            </button>
          )}
        </p>
      )}

      <form className="settings-block task-create-form" onSubmit={handleCreate} aria-label="Create task">
        <div className="task-create-row">
          <label className="sr-only" htmlFor="new-task-title">New task title</label>
          <input
            id="new-task-title"
            className="task-title-input"
            type="text"
            maxLength={300}
            value={draft.title}
            disabled={!online || tasks.creating}
            placeholder="Add a task…"
            onChange={(event) => {
              setDraft((prev) => ({ ...prev, title: event.target.value }))
              if (formError) setFormError('')
            }}
          />
          <button
            className="task-primary-btn"
            type="submit"
            disabled={!online || tasks.creating || !draft.title.trim()}
          >
            {tasks.creating ? (
              <Loader2 className="auth-spinner" size={16} aria-hidden="true" />
            ) : (
              <Plus size={17} aria-hidden="true" />
            )}
            Add task
          </button>
        </div>

        <button
          className="task-details-toggle"
          type="button"
          aria-expanded={showDetails}
          onClick={() => setShowDetails((prev) => !prev)}
        >
          {showDetails ? <ChevronUp size={15} aria-hidden="true" /> : <ChevronDown size={15} aria-hidden="true" />}
          {showDetails ? 'Hide details' : 'Add notes, priority, status, or due date'}
        </button>

        {showDetails && (
          <div className="task-create-details">
            <label className="task-field">
              <span>Notes (optional)</span>
              <textarea
                rows={2}
                value={draft.notes}
                disabled={!online || tasks.creating}
                placeholder="Details or context for this task"
                onChange={(event) => setDraft((prev) => ({ ...prev, notes: event.target.value }))}
              />
            </label>
            <div className="task-meta-grid">
              <label className="task-field">
                <span>Status</span>
                <select
                  value={draft.status}
                  disabled={!online || tasks.creating}
                  onChange={(event) => setDraft((prev) => ({ ...prev, status: event.target.value }))}
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In progress</option>
                  <option value="completed">Completed</option>
                </select>
              </label>
              <label className="task-field">
                <span>Priority</span>
                <select
                  value={draft.priority}
                  disabled={!online || tasks.creating}
                  onChange={(event) => setDraft((prev) => ({ ...prev, priority: event.target.value }))}
                >
                  <option value="1">High</option>
                  <option value="2">Normal</option>
                  <option value="3">Low</option>
                </select>
              </label>
              <label className="task-field task-field-due">
                <span>Due date (optional)</span>
                <input
                  type="datetime-local"
                  value={draft.dueAt}
                  disabled={!online || tasks.creating}
                  onChange={(event) => setDraft((prev) => ({ ...prev, dueAt: event.target.value }))}
                />
              </label>
            </div>
          </div>
        )}

        {formError && <p className="task-inline-error" role="alert">{formError}</p>}
      </form>

      <div className="tasks-toolbar">
        <div className="tasks-filters" role="group" aria-label="Filter tasks by status">
          {filterOptions.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              className="task-filter-btn"
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
            >
              {label}
              <span className="task-filter-count">{tasks.counts[id]}</span>
            </button>
          ))}
        </div>
        <label className="history-search tasks-search">
          <Search size={17} aria-hidden="true" />
          <span className="sr-only">Search tasks</span>
          <input
            type="search"
            value={query}
            placeholder="Search tasks"
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      </div>

      {filteredTasks.length > 0 ? (
        <ul className="task-list" aria-label="Tasks list">
          {filteredTasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              busy={tasks.busyId === task.id}
              online={online}
              onToggle={tasks.toggleTaskCompleted}
              onUpdate={tasks.updateTask}
              onDelete={tasks.deleteTask}
            />
          ))}
        </ul>
      ) : (
        <div className="history-placeholder tasks-empty" role="status">
          {tasks.loading ? (
            <Loader2 className="auth-spinner" size={24} aria-hidden="true" />
          ) : (
            <ListTodo size={24} aria-hidden="true" />
          )}
          <p>
            {tasks.loading
              ? 'Loading tasks…'
              : !online && tasks.items.length === 0
                ? 'Connect to the internet to load your tasks.'
                : trimmedQuery || filter !== 'all'
                  ? 'No tasks match your current filter.'
                  : 'No tasks yet. Add your first task above.'}
          </p>
        </div>
      )}
    </div>
  )
}
