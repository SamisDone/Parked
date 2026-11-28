import { invoke } from '@tauri-apps/api/core'

export type TaskStatus = 'parked' | 'active' | 'completed'
export type StatusAction = 'resume' | 'park' | 'complete' | 'reopen'

export type Task = {
  id: string
  title: string
  progressNote: string
  nextAction: string
  status: TaskStatus
  createdAt: string
  updatedAt: string
  completedAt: string | null
}

export type TaskInput = {
  title: string
  progressNote: string
  nextAction: string
}

// Rust commands reject with `{ kind, message }`, where the message is already
// written for the user.
export function errorMessage(error: unknown): string {
  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof error.message === 'string'
  ) {
    return error.message
  }
  return 'Something went wrong. Please try again.'
}

export function listUnfinishedTasks() {
  return invoke<Task[]>('list_unfinished_tasks')
}

export function listCompletedTasks() {
  return invoke<Task[]>('list_completed_tasks')
}

export function getTask(id: string) {
  return invoke<Task>('get_task', { id })
}

export function createTask(input: TaskInput) {
  return invoke<Task>('create_task', { input })
}

export function updateTask(id: string, input: TaskInput) {
  return invoke<Task>('update_task', { id, input })
}

export function changeTaskStatus(id: string, action: StatusAction) {
  return invoke<Task>('change_task_status', { id, action })
}

export function deleteTask(id: string) {
  return invoke<void>('delete_task', { id })
}
