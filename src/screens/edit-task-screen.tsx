import { useCallback } from 'react'
import { toast } from 'sonner'

import { LoadError } from '@/components/load-error'
import { TaskForm } from '@/components/task-form'
import { useLoad } from '@/hooks/use-load'
import { getTask, updateTask, type TaskInput } from '@/lib/api'
import { toTaskInput } from '@/lib/tasks'
import { useNavigation, type ListScreen } from '@/store/navigation'

type EditTaskScreenProps = {
  taskId: string
  returnTo: ListScreen
}

export function EditTaskScreen({ taskId, returnTo }: EditTaskScreenProps) {
  const navigate = useNavigation((state) => state.navigate)
  const load = useCallback(() => getTask(taskId), [taskId])
  const { data: task, error, reload } = useLoad(load)

  function backToDetails() {
    navigate({ name: 'details', taskId, returnTo })
  }

  async function save(input: TaskInput) {
    await updateTask(taskId, input)
    toast.success('Changes saved')
    backToDetails()
  }

  if (error) {
    return (
      <LoadError message={error} onRetry={reload} onBack={() => navigate({ name: returnTo })} />
    )
  }
  if (!task) {
    return null
  }

  return (
    <TaskForm
      heading="Edit task"
      submitLabel="Save changes"
      initial={toTaskInput(task)}
      onSubmit={save}
      onCancel={backToDetails}
    />
  )
}
