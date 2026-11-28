import { useCallback } from 'react'

import { LoadError } from '@/components/load-error'
import { SearchField } from '@/components/search-field'
import { SelectorBar } from '@/components/selector-bar'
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
import { Icon } from '@/components/ui/icon'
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
      <section className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-16 text-center">
        <Icon name="pin" className="mb-3 size-12 text-[48px] text-muted-foreground" />
        <h1 className="text-subtitle">Nothing parked yet.</h1>
        <p className="max-w-sm text-muted-foreground text-pretty">
          Save where you stopped working so you can pick it back up later.
        </p>
        <Button className="mt-4" onClick={() => navigate({ name: 'create' })}>
          Park your first task
        </Button>
      </section>
    )
  }

  return (
    <section className="mx-auto flex w-full max-w-250 flex-col px-5 pt-7 pb-9 sm:px-9">
      <h1 className="text-title">Tasks</h1>
      <Toolbar />
      {tasks.length === 0 ? (
        <p role="status" className="py-10 text-center text-muted-foreground">
          {noResultsText(scope, search)}
        </p>
      ) : (
        <ul className="flex flex-col gap-1">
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
    <div className="mt-5 mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
      <SelectorBar label="Show" options={SCOPES} value={homeScope} onChange={setHomeScope} />
      <div className="ml-auto flex min-w-0 flex-1 basis-64 items-center justify-end gap-2">
        <SearchField label="Search tasks" value={homeSearch} onChange={setHomeSearch} />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" aria-label={`Sort: ${sortLabel}`}>
              <Icon name="sort" />
              <span className="max-sm:sr-only">{sortLabel}</span>
              <Icon name="chevronDown" className="text-[10px] text-muted-foreground" />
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
    </div>
  )
}
