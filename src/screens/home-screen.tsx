import { SquareParking } from 'lucide-react'

import { LoadError } from '@/components/load-error'
import { TaskCard } from '@/components/task-card'
import { Button } from '@/components/ui/button'
import { useLoad } from '@/hooks/use-load'
import { listUnfinishedTasks } from '@/lib/api'
import { useNavigation } from '@/store/navigation'

export function HomeScreen() {
  const navigate = useNavigation((state) => state.navigate)
  const { data: tasks, error, reload } = useLoad(listUnfinishedTasks)

  if (error) {
    return <LoadError message={error} onRetry={reload} />
  }
  if (!tasks) {
    return null
  }
  if (tasks.length === 0) {
    return (
      <section className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-16 text-center">
        <SquareParking className="size-10 text-muted-foreground" strokeWidth={1.5} aria-hidden />
        <h1 className="text-lg font-semibold">Nothing parked yet.</h1>
        <p className="max-w-sm text-sm text-muted-foreground text-pretty">
          Save where you stopped working so you can pick it back up later.
        </p>
        <Button className="mt-3" onClick={() => navigate({ name: 'create' })}>
          Park your first task
        </Button>
      </section>
    )
  }

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-4 p-4 sm:p-6">
      <h1 className="text-lg font-semibold">Tasks</h1>
      <ul className="flex flex-col gap-2">
        {tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            onOpen={() => navigate({ name: 'details', taskId: task.id, returnTo: 'home' })}
            onChanged={reload}
          />
        ))}
      </ul>
    </section>
  )
}
