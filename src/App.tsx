import { useEffect, useState } from 'react'
import { cn } from 'cn'

import { Button } from '@/components/ui/button'
import { Icon, type IconName } from '@/components/ui/icon'
import { Toaster } from '@/components/ui/sonner'
import { useCtrlShortcut } from '@/hooks/use-ctrl-shortcut'
import { useTrayActions } from '@/hooks/use-tray-actions'
import { getSettings } from '@/lib/api'
import { CompletedScreen } from '@/screens/completed-screen'
import { CreateTaskScreen } from '@/screens/create-task-screen'
import { EditTaskScreen } from '@/screens/edit-task-screen'
import { HomeScreen } from '@/screens/home-screen'
import { OnboardingScreen } from '@/screens/onboarding-screen'
import { SettingsScreen } from '@/screens/settings-screen'
import { TaskDetailsScreen } from '@/screens/task-details-screen'
import { isFlowScreen, useNavigation, type ListScreen, type Screen } from '@/store/navigation'
import { useTheme } from '@/store/theme'

type Section = ListScreen | 'settings'

function App() {
  const screen = useNavigation((state) => state.screen)
  const theme = useTheme((state) => state.theme)
  const navigate = useNavigation((state) => state.navigate)
  // Nothing is shown until the settings say whether this is the first launch,
  // so Home never flashes up before onboarding.
  const [settingsChecked, setSettingsChecked] = useState(false)
  useTrayActions()
  useCtrlShortcut('n', () => {
    if (!isFlowScreen(screen)) {
      navigate({ name: 'create' })
    }
  })

  // The cached theme was applied before the first render; this brings it in
  // line with the saved setting in case the cache was missing or stale.
  useEffect(() => {
    getSettings().then(
      (settings) => {
        useTheme.getState().setTheme(settings.theme)
        if (!settings.onboarded) {
          useNavigation.getState().navigate({ name: 'onboarding' })
        }
        setSettingsChecked(true)
      },
      (error: unknown) => {
        // Home then explains why the database could not be read, which
        // onboarding could not save to anyway.
        console.error('Parked could not load its settings', error)
        setSettingsChecked(true)
      },
    )
  }, [])

  if (!settingsChecked) {
    return null
  }

  const section = sectionOf(screen)

  // The Windows 11 NavigationView layout: the pane sits on the window
  // background and the page on a lighter layer with a rounded corner.
  return (
    <div className="flex h-svh">
      {section && <NavigationPane section={section} />}
      <main
        className={cn(
          'flex min-w-0 flex-1 flex-col overflow-y-auto bg-layer',
          section && 'rounded-tl-[8px] border-t border-l border-card-stroke',
          // Settings only just overflows the default window, and a scrollbar
          // there draws more attention than the last row it reveals.
          screen.name === 'settings' && '[scrollbar-width:none]',
        )}
      >
        <CurrentScreen screen={screen} />
      </main>
      <Toaster theme={theme} position="bottom-right" />
    </div>
  )
}

// Forms and onboarding have no section, so the navigation pane is hidden
// there; leaving a form must go through Cancel, which guards unsaved changes,
// and onboarding ends on Home.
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
    case 'onboarding':
      return null
  }
}

// Collapses to icons below the sm breakpoint, like NavigationView's compact
// mode, so a narrow window keeps its room for the page.
function NavigationPane({ section }: { section: Section }) {
  const navigate = useNavigation((state) => state.navigate)

  return (
    <nav aria-label="Parked" className="flex w-12 shrink-0 flex-col gap-1 px-1 pt-1 pb-1 sm:w-55">
      <Button
        className="mx-0.5 mt-1 mb-3 h-9 sm:justify-start sm:px-3"
        aria-keyshortcuts="Control+N"
        onClick={() => navigate({ name: 'create' })}
      >
        <Icon name="add" />
        <span className="max-sm:sr-only">Park a task</span>
      </Button>
      <NavItem
        icon="taskList"
        label="Tasks"
        current={section === 'home'}
        onClick={() => navigate({ name: 'home' })}
      />
      <NavItem
        icon="completed"
        label="Completed"
        current={section === 'completed'}
        onClick={() => navigate({ name: 'completed' })}
      />
      <div className="mt-auto">
        <NavItem
          icon="settings"
          label="Settings"
          current={section === 'settings'}
          onClick={() => navigate({ name: 'settings' })}
        />
      </div>
    </nav>
  )
}

type NavItemProps = {
  icon: IconName
  label: string
  current: boolean
  onClick: () => void
}

function NavItem({ icon, label, current, onClick }: NavItemProps) {
  return (
    <button
      type="button"
      aria-current={current ? 'page' : undefined}
      title={label}
      onClick={onClick}
      className="relative flex h-9 w-full items-center gap-3 rounded-[4px] px-3 text-sm outline-none transition-colors duration-[83ms] hover:bg-subtle-hover focus-visible:outline-2 focus-visible:outline-ring active:bg-subtle-pressed active:text-muted-foreground aria-[current=page]:bg-subtle-hover aria-[current=page]:before:absolute aria-[current=page]:before:top-1/2 aria-[current=page]:before:left-0 aria-[current=page]:before:h-4 aria-[current=page]:before:w-[3px] aria-[current=page]:before:-translate-y-1/2 aria-[current=page]:before:rounded-full aria-[current=page]:before:bg-primary"
    >
      <Icon name={icon} />
      <span className="truncate max-sm:sr-only">{label}</span>
    </button>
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
    case 'onboarding':
      return <OnboardingScreen />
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
