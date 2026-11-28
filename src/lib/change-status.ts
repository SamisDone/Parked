import { toast } from 'sonner'

import { changeTaskStatus, errorMessage, type StatusAction } from '@/lib/api'

const CONFIRMATIONS: Record<StatusAction, string> = {
  resume: 'Task resumed',
  park: 'Task parked',
  complete: 'Task completed',
  reopen: 'Task reopened',
}

// Reports the outcome as a toast so every screen confirms or explains a status
// change the same way. Resolves to whether the change was saved.
export async function changeStatusWithToast(id: string, action: StatusAction): Promise<boolean> {
  try {
    await changeTaskStatus(id, action)
    toast.success(CONFIRMATIONS[action])
    return true
  } catch (error) {
    toast.error(errorMessage(error))
    return false
  }
}
