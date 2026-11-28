import { useCallback } from 'react'
import { ArrowDownUp, SquareParking } from 'lucide-react'

import { LoadError } from '@/components/load-error'
import { SearchField } from '@/components/search-field'
import { TaskCard } from '@/components/task-card'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useLoad } from '@/hooks/use-load'
import { listTasks } from '@/lib/api'
import { useListView, type HomeScope, type HomeSort } from '@/store/list-view'
import { useNavigation } from '@/store/navigation'

const SCOPES: { value: HomeScope; label: string }[] = [
  { value: 'unfinished', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'parked', label: 'Parked' },
]

const SORTS: { value: HomeSort; label: string }[] = [
  { value: 'updated', label: 'Recently updated' },
  { value: 'created', label: 'Recently created' },
  { value: 'title', label: 'Alphabetical' },
]

export function HomeScreen() {
  const navigate = useNavigation((state) => state.navigate)
  const { homeSearch: search, homeScope: scope, homeSort: sort } = useListView()
  const load = useCallback(() => listTasks({ scope, search, sort }), [scope, search, sort])
  const { data: tasks, error, reload } = useLoad(load)

  if (error) {
    return <LoadError message={error} onRetry={reload} />
  }
  if (!tasks) {
    return null
  }
  if (tasks.length === 0 && scope === 'unfinished' && search.trim() === '') {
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
      <Toolbar />
      {tasks.length === 0 ? (
        <p role="status" className="py-8 text-center text-sm text-muted-foreground">
          {noResultsText(scope, search)}
        </p>
      ) : (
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
      )}
    </section>
  )
}

function noResultsText(scope: HomeScope, search: string): string {
  if (search.trim() !== '') {
    return `No tasks match “${search.trim()}”.`
  }
  return scope === 'active' ? 'No active tasks.' : 'No parked tasks.'
}

function Toolbar() {
  const { homeSearch, homeScope, homeSort, setHomeSearch, setHomeScope, setHomeSort } =
    useListView()
  const sortLabel = SORTS.find((option) => option.value === homeSort)?.label

  return (
    <div className="flex flex-wrap items-center gap-2">
      <SearchField label="Search tasks" value={homeSearch} onChange={setHomeSearch} />
      <div role="group" aria-label="Show" className="flex rounded-lg border p-0.5">
        {SCOPES.map((option) => (
          <Button
            key={option.value}
            variant="ghost"
            size="sm"
            aria-pressed={homeScope === option.value}
            className="h-6 text-muted-foreground aria-pressed:bg-muted aria-pressed:text-foreground"
            onClick={() => setHomeScope(option.value)}
          >
            {option.label}
          </Button>
        ))}
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" aria-label={`Sort: ${sortLabel}`}>
            <ArrowDownUp />
            {sortLabel}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Sort by</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={homeSort}
            onValueChange={(value) => {
              const option = SORTS.find((candidate) => candidate.value === value)
              if (option) setHomeSort(option.value)
            }}
          >
            {SORTS.map((option) => (
              <DropdownMenuRadioItem key={option.value} value={option.value}>
                {option.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
