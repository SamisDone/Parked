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
  resourceCount: number
}

export type TaskInput = {
  title: string
  progressNote: string
  nextAction: string
}

export type TaskScope = 'unfinished' | 'active' | 'parked' | 'completed'
export type SortOrder = 'updated' | 'created' | 'title' | 'completed'

// With a search, results come back most relevant first; the sort order
// decides between equally relevant tasks.
export type TaskQuery = { scope: TaskScope; search: string; sort: SortOrder }

export type ResourceType = 'file' | 'folder' | 'url'

export type Resource = {
  id: string
  taskId: string
  resourceType: ResourceType
  name: string
  path: string | null
  url: string | null
  createdAt: string
  // Whether the file or folder is at its saved path right now. Links are
  // always available because Parked never fetches them.
  available: boolean
}

export type NewResource =
  { kind: 'path'; path: string } | { kind: 'url'; url: string; name: string }

export type ResourceChanges = { add: NewResource[]; remove: string[] }

export type PathInfo = {
  path: string
  name: string
  resourceType: 'file' | 'folder'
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

export function listTasks(query: TaskQuery) {
  return invoke<Task[]>('list_tasks', { query })
}

export function getTask(id: string) {
  return invoke<Task>('get_task', { id })
}

export function createTask(input: TaskInput, resources: NewResource[]) {
  return invoke<Task>('create_task', { input, resources })
}

export function updateTask(id: string, input: TaskInput, changes: ResourceChanges) {
  return invoke<Task>('update_task', { id, input, changes })
}

export function changeTaskStatus(id: string, action: StatusAction) {
  return invoke<Task>('change_task_status', { id, action })
}

export function deleteTask(id: string) {
  return invoke<void>('delete_task', { id })
}

export function listResources(taskId: string) {
  return invoke<Resource[]>('list_resources', { taskId })
}

// Resolves to the resources that were added; anything already attached to the
// task is skipped.
export function addResources(taskId: string, resources: NewResource[]) {
  return invoke<Resource[]>('add_resources', { taskId, resources })
}

export function updateLink(id: string, url: string, name: string) {
  return invoke<Resource>('update_link', { id, url, name })
}

export function relinkResource(id: string, path: string) {
  return invoke<Resource>('relink_resource', { id, path })
}

export function removeResource(id: string) {
  return invoke<void>('remove_resource', { id })
}

export function describePaths(paths: string[]) {
  return invoke<PathInfo[]>('describe_paths', { paths })
}

// Resolves to the link as it will be stored, or rejects with what to fix.
export function checkUrl(url: string) {
  return invoke<string>('check_url', { url })
}

export function openResource(id: string) {
  return invoke<void>('open_resource', { id })
}

export function revealResource(id: string) {
  return invoke<void>('reveal_resource', { id })
}

export function pickFiles(multiple: boolean) {
  return invoke<string[]>('pick_files', { multiple })
}

export function pickFolder() {
  return invoke<string | null>('pick_folder')
}

export type Theme = 'light' | 'dark' | 'system'

// inUse: the system or another app refused the saved shortcut.
// unsupported: the session cannot deliver global shortcuts, as on Wayland.
export type ShortcutStatus = 'active' | 'inUse' | 'unsupported'

export type Settings = {
  theme: Theme
  closeToTray: boolean
  minimizeToTray: boolean
  shortcut: string
  shortcutStatus: ShortcutStatus
  // False when the desktop shows no tray icons, as on GNOME without the
  // AppIndicator extension, so the tray options cannot work.
  trayAvailable: boolean
  // False on Wayland, which never tells apps their window was minimized.
  minimizeReported: boolean
  launchAtStartup: boolean
  dataDir: string
  // False until the first-launch onboarding has been finished.
  onboarded: boolean
}

export function getSettings() {
  return invoke<Settings>('get_settings')
}

export function setTheme(theme: Theme) {
  return invoke<void>('set_theme', { theme })
}

export function setCloseToTray(enabled: boolean) {
  return invoke<void>('set_close_to_tray', { enabled })
}

export function setMinimizeToTray(enabled: boolean) {
  return invoke<void>('set_minimize_to_tray', { enabled })
}

export function setLaunchAtStartup(enabled: boolean) {
  return invoke<void>('set_launch_at_startup', { enabled })
}

// Rejects, keeping the current shortcut, when the system or another app
// already uses the combination.
export function setShortcut(shortcut: string) {
  return invoke<void>('set_shortcut', { shortcut })
}

export function completeOnboarding() {
  return invoke<void>('complete_onboarding')
}

export function openDataFolder() {
  return invoke<void>('open_data_folder')
}

export function deleteAllTasks() {
  return invoke<void>('delete_all_tasks')
}
