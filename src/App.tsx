import { Plus } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Toaster } from '@/components/ui/sonner'
import { CompletedScreen } from '@/screens/completed-screen'
import { CreateTaskScreen } from '@/screens/create-task-screen'
import { EditTaskScreen } from '@/screens/edit-task-screen'
import { HomeScreen } from '@/screens/home-screen'
import { TaskDetailsScreen } from '@/screens/task-details-screen'
import { useNavigation, type ListScreen, type Screen } from '@/store/navigation'

function App() {
  const screen = useNavigation((state) => state.screen)

  return (
    <div className="flex min-h-svh flex-col">
      <AppHeader section={sectionOf(screen)} />
      <main className="flex flex-1 flex-col">
        <CurrentScreen screen={screen} />
      </main>
      {/* The app is dark-only until the theme setting lands with Settings. */}
      <Toaster theme="dark" position="bottom-right" />
    </div>
  )
}

// Forms have no section so the header hides its navigation there; leaving a
// form must go through Cancel, which guards unsaved changes.
function sectionOf(screen: Screen): ListScreen | null {
  switch (screen.name) {
    case 'home':
    case 'completed':
      return screen.name
    case 'details':
      return screen.returnTo
    case 'create':
    case 'edit':
      return null
  }
}

function AppHeader({ section }: { section: ListScreen | null }) {
  const navigate = useNavigation((state) => state.navigate)

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4 sm:px-6">
      <span className="mr-auto text-base font-semibold tracking-tight">Parked</span>
      {section && (
        <>
          <nav aria-label="Task lists" className="flex items-center gap-1">
            <NavButton current={section === 'home'} onClick={() => navigate({ name: 'home' })}>
              Tasks
            </NavButton>
            <NavButton
              current={section === 'completed'}
              onClick={() => navigate({ name: 'completed' })}
            >
              Completed
            </NavButton>
          </nav>
          <Button size="sm" onClick={() => navigate({ name: 'create' })}>
            <Plus />
            Park a task
          </Button>
        </>
      )}
    </header>
  )
}

type NavButtonProps = {
  current: boolean
  onClick: () => void
  children: string
}

function NavButton({ current, onClick, children }: NavButtonProps) {
  return (
    <Button
      variant="ghost"
      size="sm"
      aria-current={current ? 'page' : undefined}
      className="text-muted-foreground aria-[current=page]:bg-muted aria-[current=page]:text-foreground"
      onClick={onClick}
    >
      {children}
    </Button>
  )
}

function CurrentScreen({ screen }: { screen: Screen }) {
  switch (screen.name) {
    case 'home':
      return <HomeScreen />
    case 'completed':
      return <CompletedScreen />
    case 'create':
      return <CreateTaskScreen />
    case 'details':
      return (
        <TaskDetailsScreen key={screen.taskId} taskId={screen.taskId} returnTo={screen.returnTo} />
      )
    case 'edit':
      return <EditTaskScreen key={screen.taskId} taskId={screen.taskId} returnTo={screen.returnTo} />
  }
}

export default App
