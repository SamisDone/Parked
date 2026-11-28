import { toast } from 'sonner'

import { TaskForm } from '@/components/task-form'
import { createTask, type ResourceChanges, type TaskInput } from '@/lib/api'
import { emptyTaskInput } from '@/lib/tasks'
import { useNavigation } from '@/store/navigation'

export function CreateTaskScreen() {
  const navigate = useNavigation((state) => state.navigate)

  async function save(input: TaskInput, { add }: ResourceChanges) {
    await createTask(input, add)
    toast.success('Checkpoint saved')
    navigate({ name: 'home' })
  }

  return (
    <TaskForm
      heading="Park a task"
      submitLabel="Save checkpoint"
      initial={emptyTaskInput}
      initialResources={[]}
      onSubmit={save}
      onCancel={() => navigate({ name: 'home' })}
    />
  )
}
