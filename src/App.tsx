import { useEffect } from 'react'
import { Plus, Settings } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Toaster } from '@/components/ui/sonner'
import { useCtrlShortcut } from '@/hooks/use-ctrl-shortcut'
import { useTrayActions } from '@/hooks/use-tray-actions'
import { getSettings } from '@/lib/api'
import { CompletedScreen } from '@/screens/completed-screen'
import { CreateTaskScreen } from '@/screens/create-task-screen'
import { EditTaskScreen } from '@/screens/edit-task-screen'
import { HomeScreen } from '@/screens/home-screen'
import { SettingsScreen } from '@/screens/settings-screen'
import { TaskDetailsScreen } from '@/screens/task-details-screen'
import { useNavigation, type ListScreen, type Screen } from '@/store/navigation'
import { useTheme } from '@/store/theme'

type Section = ListScreen | 'settings'

function App() {
  const screen = useNavigation((state) => state.screen)
  const theme = useTheme((state) => state.theme)
  const navigate = useNavigation((state) => state.navigate)
  useTrayActions()
  useCtrlShortcut('n', () => {
    // From a form, a new checkpoint would throw away what is being typed.
    if (screen.name !== 'create' && screen.name !== 'edit') {
      navigate({ name: 'create' })
    }
  })

  // The cached theme was applied before the first render; this brings it in
  // line with the saved setting in case the cache was missing or stale.
  useEffect(() => {
    getSettings().then(
      (settings) => useTheme.getState().setTheme(settings.theme),
      (error: unknown) => console.error('Parked could not load the theme setting', error),
    )
  }, [])

  return (
    <div className="flex min-h-svh flex-col">
      <AppHeader section={sectionOf(screen)} />
      <main className="flex flex-1 flex-col">
        <CurrentScreen screen={screen} />
      </main>
      <Toaster theme={theme} position="bottom-right" />
    </div>
  )
}

// Forms have no section so the header hides its navigation there; leaving a
// form must go through Cancel, which guards unsaved changes.
function sectionOf(screen: Screen): Section | null {
  switch (screen.name) {
    case 'home':
    case 'completed':
    case 'settings':
      return screen.name
    case 'details':
      return screen.returnTo
    case 'create':
    case 'edit':
      return null
  }
}

function AppHeader({ section }: { section: Section | null }) {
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
          <Button
            size="sm"
            aria-keyshortcuts="Control+N"
            onClick={() => navigate({ name: 'create' })}
          >
            <Plus />
            Park a task
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Settings"
            aria-current={section === 'settings' ? 'page' : undefined}
            className="text-muted-foreground aria-[current=page]:bg-muted aria-[current=page]:text-foreground"
            onClick={() => navigate({ name: 'settings' })}
          >
            <Settings />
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
    case 'settings':
      return <SettingsScreen />
    case 'create':
      return <CreateTaskScreen />
    case 'details':
      return (
        <TaskDetailsScreen key={screen.taskId} taskId={screen.taskId} returnTo={screen.returnTo} />
      )
    case 'edit':
      return (
        <EditTaskScreen key={screen.taskId} taskId={screen.taskId} returnTo={screen.returnTo} />
      )
  }
}

export default App
