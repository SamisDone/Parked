import { LoadError } from '@/components/load-error'
import { useLoad } from '@/hooks/use-load'
import { listCompletedTasks } from '@/lib/api'
import { formatDay } from '@/lib/format-time'
import { useNavigation } from '@/store/navigation'

export function CompletedScreen() {
  const navigate = useNavigation((state) => state.navigate)
  const { data: tasks, error, reload } = useLoad(listCompletedTasks)

  if (error) {
    return <LoadError message={error} onRetry={reload} />
  }
  if (!tasks) {
    return null
  }

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-4 p-4 sm:p-6">
      <h1 className="text-lg font-semibold">Completed</h1>
      {tasks.length === 0 ? (
        <p className="text-sm text-muted-foreground">Tasks you complete will appear here.</p>
      ) : (
        <ul className="divide-y rounded-xl border">
          {tasks.map((task) => (
            <li key={task.id}>
              <button
                type="button"
                onClick={() =>
                  navigate({ name: 'details', taskId: task.id, returnTo: 'completed' })
                }
                className="flex w-full flex-col items-start gap-0.5 px-4 py-3 text-left outline-none transition-colors first:rounded-t-xl last:rounded-b-xl hover:bg-muted/40 focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span className="max-w-full truncate font-medium">{task.title}</span>
                {task.completedAt && (
                  <span className="text-xs text-muted-foreground">
                    Completed {formatDay(task.completedAt)}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
