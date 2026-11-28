import type { Task, TaskInput, TaskStatus } from '@/lib/api'

export const TITLE_MAX_CHARS = 200
export const PROGRESS_NOTE_MAX_CHARS = 10_000
export const NEXT_ACTION_MAX_CHARS = 5_000

export const STATUS_LABELS: Record<TaskStatus, string> = {
  parked: 'Parked',
  active: 'Active',
  completed: 'Completed',
}

export const emptyTaskInput: TaskInput = { title: '', progressNote: '', nextAction: '' }

export type TaskInputErrors = Partial<Record<keyof TaskInput, string>>

// Spreading a string iterates code points, which is what Rust's
// `chars().count()` counts. `.length` would count UTF-16 units instead and
// disagree with the backend on emoji and other astral characters.
export function characterCount(value: string): number {
  return [...value].length
}

export function toTaskInput(task: Task): TaskInput {
  return { title: task.title, progressNote: task.progressNote, nextAction: task.nextAction }
}

// Mirrors what the backend stores: the title is trimmed, notes are kept as typed.
export function normalizeTaskInput(input: TaskInput): TaskInput {
  return { ...input, title: input.title.trim() }
}

export function hasChanges(initial: TaskInput, current: TaskInput): boolean {
  const a = normalizeTaskInput(initial)
  const b = normalizeTaskInput(current)
  return a.title !== b.title || a.progressNote !== b.progressNote || a.nextAction !== b.nextAction
}

export function validateTaskInput(input: TaskInput): TaskInputErrors {
  const errors: TaskInputErrors = {}
  const title = input.title.trim()

  if (title === '') {
    errors.title = 'Give the task a title.'
  } else if (characterCount(title) > TITLE_MAX_CHARS) {
    errors.title = 'The title can be at most 200 characters.'
  }
  if (characterCount(input.progressNote) > PROGRESS_NOTE_MAX_CHARS) {
    errors.progressNote = 'The progress note can be at most 10,000 characters.'
  }
  if (characterCount(input.nextAction) > NEXT_ACTION_MAX_CHARS) {
    errors.nextAction = 'The next action can be at most 5,000 characters.'
  }
  return errors
}
