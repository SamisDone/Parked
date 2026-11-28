import { useCallback } from 'react'

import { LoadError } from '@/components/load-error'
import { SearchField } from '@/components/search-field'
import { Icon } from '@/components/ui/icon'
import { useLoad } from '@/hooks/use-load'
import { listTasks } from '@/lib/api'
import { formatDay } from '@/lib/format-time'
import { useListView } from '@/store/list-view'
import { useNavigation } from '@/store/navigation'

export function CompletedScreen() {
  const navigate = useNavigation((state) => state.navigate)
  const search = useListView((state) => state.completedSearch)
  const setSearch = useListView((state) => state.setCompletedSearch)
  const load = useCallback(
    () => listTasks({ scope: 'completed', search, sort: 'completed' }),
    [search],
  )
  const { data: tasks, error, reload } = useLoad(load)
  const searching = search.trim() !== ''

  if (error) {
    return <LoadError message={error} onRetry={reload} />
  }
  if (!tasks) {
    return null
  }

  return (
    <section className="mx-auto flex w-full max-w-250 flex-col px-5 pt-7 pb-9 sm:px-9">
      <h1 className="text-title">Completed</h1>
      {(tasks.length > 0 || searching) && (
        // The field grows along a row; on its own in this column it would
        // stretch to its flex basis in height instead.
        <div className="mt-5 mb-3 flex">
          <SearchField label="Search completed tasks" value={search} onChange={setSearch} />
        </div>
      )}
      {tasks.length === 0 ? (
        <p role="status" className="mt-5 text-muted-foreground">
          {searching
            ? `No completed tasks match “${search.trim()}”.`
            : 'Tasks you complete will appear here.'}
        </p>
      ) : (
        <ul className="flex flex-col gap-1">
          {tasks.map((task) => (
            <li key={task.id}>
              <button
                type="button"
                onClick={() =>
                  navigate({ name: 'details', taskId: task.id, returnTo: 'completed' })
                }
                className="flex w-full items-center gap-4 rounded-[4px] border border-card-stroke bg-card px-4 py-3 text-left outline-none transition-colors duration-[83ms] hover:bg-card-hover focus-visible:outline-2 focus-visible:outline-ring"
              >
                <Icon name="completed" className="size-5 text-xl text-success" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate">{task.title}</span>
                  {task.completedAt && (
                    <span className="text-caption text-muted-foreground">
                      Completed {formatDay(task.completedAt)}
                    </span>
                  )}
                </span>
                <Icon name="chevronRight" className="text-xs text-muted-foreground" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
