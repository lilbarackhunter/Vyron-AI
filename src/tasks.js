import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from './lib/supabase.js'

const TASK_COLUMNS = 'id, user_id, title, notes, status, priority, due_at, completed_at, botpress_conversation_id, created_at, updated_at'
const VALID_STATUSES = new Set(['open', 'in_progress', 'completed'])
const VALID_PRIORITIES = new Set([1, 2, 3])
const STATUS_ORDER = { in_progress: 0, open: 1, completed: 2 }

export const PRIORITY_LABELS = { 1: 'High', 2: 'Normal', 3: 'Low' }
export const STATUS_LABELS = { open: 'Open', in_progress: 'In progress', completed: 'Completed' }

function readableTaskError(error) {
  const code = error?.code || ''
  const message = typeof error?.message === 'string' ? error.message : ''
  if (
    code === '42P01' ||
    code === 'PGRST205' ||
    /relation .*tasks.* does not exist/i.test(message) ||
    /could not find the table.*tasks/i.test(message)
  ) {
    return 'The tasks table is not set up in Supabase yet. Run the tasks migration and reload the schema cache.'
  }
  if (code === 'PGRST204' || /could not find the .* column.*tasks/i.test(message)) {
    return 'The tasks table schema is out of date in Supabase. Apply the latest tasks migration and reload the schema cache.'
  }
  if (code === '42501' || /permission denied|row-level security/i.test(message)) {
    return 'You do not have permission to change this task. Try signing in again.'
  }
  if (/title_not_empty|length/i.test(message)) {
    return 'Task title must be between 1 and 300 characters.'
  }
  if (/failed to fetch|network|fetch/i.test(message)) {
    return 'Network problem. Check your connection and try again.'
  }
  return 'Could not update tasks. Please try again.'
}

export function toDateTimeLocal(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.valueOf())) return ''
  const pad = (value) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function fromDateTimeLocal(value) {
  const trimmed = typeof value === 'string' ? value.trim() : ''
  if (!trimmed) return { ok: true, value: null }
  const date = new Date(trimmed)
  if (Number.isNaN(date.valueOf())) return { ok: false, error: 'Enter a valid due date and time.' }
  return { ok: true, value: date.toISOString() }
}

function normalizeTaskInput(input, existingTask = null) {
  const title = typeof input.title === 'string' ? input.title.trim() : ''
  if (!title) return { ok: false, error: 'Enter a task title.' }
  if (title.length > 300) return { ok: false, error: 'Task title must be 300 characters or fewer.' }

  const rawNotes = typeof input.notes === 'string' ? input.notes.trim() : ''
  const notes = rawNotes || null

  const status = VALID_STATUSES.has(input.status) ? input.status : (existingTask?.status || 'open')
  const priorityNumber = Number(input.priority)
  const priority = VALID_PRIORITIES.has(priorityNumber) ? priorityNumber : (existingTask?.priority || 2)

  const due = Object.hasOwn(input, 'due_at')
    ? { ok: true, value: input.due_at ?? null }
    : fromDateTimeLocal(input.dueAt)
  if (!due.ok) return due

  let completed_at = null
  if (status === 'completed') {
    completed_at = existingTask?.status === 'completed' && existingTask.completed_at
      ? existingTask.completed_at
      : new Date().toISOString()
  }

  return {
    ok: true,
    payload: { title, notes, status, priority, due_at: due.value, completed_at },
  }
}

export function sortTasks(tasks) {
  return [...tasks].sort((a, b) => {
    const statusDiff = (STATUS_ORDER[a.status] ?? 9) - (STATUS_ORDER[b.status] ?? 9)
    if (statusDiff !== 0) return statusDiff
    if (a.status !== 'completed') {
      const priorityDiff = (a.priority ?? 2) - (b.priority ?? 2)
      if (priorityDiff !== 0) return priorityDiff
      const aDue = a.due_at ? new Date(a.due_at).valueOf() : Number.POSITIVE_INFINITY
      const bDue = b.due_at ? new Date(b.due_at).valueOf() : Number.POSITIVE_INFINITY
      if (aDue !== bDue) return aDue - bDue
    } else {
      const aDone = a.completed_at || a.updated_at || ''
      const bDone = b.completed_at || b.updated_at || ''
      if (aDone !== bDone) return bDone.localeCompare(aDone)
    }
    return (b.created_at || '').localeCompare(a.created_at || '')
  })
}

export function useTasks(userId) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(Boolean(supabase && userId))
  const [creating, setCreating] = useState(false)
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')
  const requestCounter = useRef(0)
  const activeUserRef = useRef(userId)

  useEffect(() => {
    activeUserRef.current = userId
  }, [userId])

  const refreshTasks = useCallback(async () => {
    if (!supabase || !userId) {
      setItems([])
      setLoading(false)
      setError('')
      return
    }
    const requestId = ++requestCounter.current
    setLoading(true)
    setError('')
    try {
      const { data, error: queryError } = await supabase
        .from('tasks')
        .select(TASK_COLUMNS)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
      if (requestId !== requestCounter.current || activeUserRef.current !== userId) return
      if (queryError) {
        setError(readableTaskError(queryError))
        return
      }
      setItems(sortTasks(data || []))
    } catch (caught) {
      if (requestId === requestCounter.current && activeUserRef.current === userId) {
        setError(readableTaskError(caught))
      }
    } finally {
      if (requestId === requestCounter.current && activeUserRef.current === userId) {
        setLoading(false)
      }
    }
  }, [userId])

  useEffect(() => {
    void refreshTasks()
    return () => { requestCounter.current += 1 }
  }, [refreshTasks])

  async function createTask(input) {
    if (!supabase || !userId) return { ok: false, error: 'Sign in to create tasks.' }
    const normalized = normalizeTaskInput(input)
    if (!normalized.ok) return normalized
    setCreating(true)
    setError('')
    try {
      // Omit user_id on insert so Postgres applies DEFAULT auth.uid() and RLS validates ownership.
      const { data, error: insertError } = await supabase
        .from('tasks')
        .insert(normalized.payload)
        .select(TASK_COLUMNS)
        .single()
      if (insertError) {
        const message = readableTaskError(insertError)
        return { ok: false, error: message }
      }
      if (activeUserRef.current === userId && data) {
        setItems((previous) => sortTasks([data, ...previous.filter((task) => task.id !== data.id)]))
      }
      return { ok: true, task: data }
    } catch (caught) {
      return { ok: false, error: readableTaskError(caught) }
    } finally {
      setCreating(false)
    }
  }

  async function updateTask(existingTask, input) {
    if (!supabase || !userId) return { ok: false, error: 'Sign in to edit tasks.' }
    if (!existingTask?.id) return { ok: false, error: 'Task not found.' }
    const normalized = normalizeTaskInput(input, existingTask)
    if (!normalized.ok) return normalized
    setBusyId(existingTask.id)
    setError('')
    try {
      // Update only the columns granted to authenticated in the tasks migration.
      const { data, error: updateError } = await supabase
        .from('tasks')
        .update(normalized.payload)
        .eq('id', existingTask.id)
        .eq('user_id', userId)
        .select(TASK_COLUMNS)
        .single()
      if (updateError) {
        const message = readableTaskError(updateError)
        return { ok: false, error: message }
      }
      if (activeUserRef.current === userId && data) {
        setItems((previous) => sortTasks(previous.map((task) => (task.id === data.id ? data : task))))
      }
      return { ok: true, task: data }
    } catch (caught) {
      return { ok: false, error: readableTaskError(caught) }
    } finally {
      setBusyId(null)
    }
  }

  async function toggleTaskCompleted(task) {
    const nextStatus = task.status === 'completed' ? 'open' : 'completed'
    const result = await updateTask(task, {
      title: task.title,
      notes: task.notes || '',
      status: nextStatus,
      priority: task.priority,
      due_at: task.due_at ?? null,
    })
    if (!result.ok) setError(result.error)
    return result
  }

  async function deleteTask(taskId) {
    if (!supabase || !userId) return { ok: false, error: 'Sign in to delete tasks.' }
    setBusyId(taskId)
    setError('')
    try {
      const { data, error: deleteError } = await supabase
        .from('tasks')
        .delete()
        .eq('id', taskId)
        .eq('user_id', userId)
        .select('id')
        .maybeSingle()
      if (deleteError) {
        const message = readableTaskError(deleteError)
        setError(message)
        return { ok: false, error: message }
      }
      if (!data) {
        void refreshTasks()
        return { ok: false, error: 'Task could not be found or was already removed.' }
      }
      if (activeUserRef.current === userId) {
        setItems((previous) => previous.filter((task) => task.id !== taskId))
      }
      return { ok: true }
    } catch (caught) {
      const message = readableTaskError(caught)
      setError(message)
      return { ok: false, error: message }
    } finally {
      setBusyId(null)
    }
  }

  const counts = items.reduce(
    (acc, task) => {
      acc.all += 1
      if (task.status === 'open') acc.open += 1
      else if (task.status === 'in_progress') acc.in_progress += 1
      else if (task.status === 'completed') acc.completed += 1
      return acc
    },
    { all: 0, open: 0, in_progress: 0, completed: 0 },
  )

  return {
    items,
    counts,
    loading,
    creating,
    busyId,
    error,
    clearError: () => setError(''),
    refreshTasks,
    createTask,
    updateTask,
    toggleTaskCompleted,
    deleteTask,
  }
}
