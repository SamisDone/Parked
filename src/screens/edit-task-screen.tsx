import { useCallback } from 'react'
import { toast } from 'sonner'

import { LoadError } from '@/components/load-error'
import { TaskForm } from '@/components/task-form'
import { useLoad } from '@/hooks/use-load'
import {
  getTask,
  listResources,
  updateTask,
  type ResourceChanges,
  type TaskInput,
} from '@/lib/api'
import { toTaskInput } from '@/lib/tasks'
import { useNavigation, type ListScreen } from '@/store/navigation'

type EditTaskScreenProps = {
  taskId: string
  returnTo: ListScreen
}

export function EditTaskScreen({ taskId, returnTo }: EditTaskScreenProps) {
  const navigate = useNavigation((state) => state.navigate)
  const load = useCallback(() => Promise.all([getTask(taskId), listResources(taskId)]), [taskId])
  const { data, error, reload } = useLoad(load)

  function backToDetails() {
    navigate({ name: 'details', taskId, returnTo })
  }

  async function save(input: TaskInput, changes: ResourceChanges) {
    await updateTask(taskId, input, changes)
    toast.success('Changes saved')
    backToDetails()
  }

  if (error) {
    return (
      <LoadError message={error} onRetry={reload} onBack={() => navigate({ name: returnTo })} />
    )
  }
  if (!data) {
    return null
  }
  const [task, resources] = data

  return (
    <TaskForm
      heading="Edit task"
      submitLabel="Save changes"
      initial={toTaskInput(task)}
      initialResources={resources}
      onSubmit={save}
      onCancel={backToDetails}
    />
  )
}
