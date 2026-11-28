import { useState, type ReactNode } from 'react'
import { toast } from 'sonner'

import { LoadError } from '@/components/load-error'
import { ShortcutRow } from '@/components/shortcut-row'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { useLoad } from '@/hooks/use-load'
import {
  completeOnboarding,
  errorMessage,
  getSettings,
  setLaunchAtStartup,
  type Settings,
} from '@/lib/api'
import { isWindows } from '@/lib/platform'
import { useNavigation } from '@/store/navigation'

type Step = 'welcome' | 'shortcut' | 'startup'

export function OnboardingScreen() {
  const { data, error, reload } = useLoad(getSettings)

  if (error) {
    return <LoadError message={error} onRetry={reload} />
  }
  if (!data) {
    return null
  }
  return <OnboardingSteps initial={data} />
}

function OnboardingSteps({ initial }: { initial: Settings }) {
  const navigate = useNavigation((state) => state.navigate)
  const [step, setStep] = useState<Step>('welcome')
  const [currentShortcut, setCurrentShortcut] = useState({
    value: initial.shortcut,
    status: initial.shortcutStatus,
  })
  const [finishing, setFinishing] = useState(false)

  async function finish(launchAtStartup: boolean) {
    setFinishing(true)
    // Only a change is sent, so answering No never asks the system to remove
    // a startup entry that does not exist.
    if (launchAtStartup !== initial.launchAtStartup) {
      try {
        await setLaunchAtStartup(launchAtStartup)
      } catch (caught) {
        // Onboarding stays open so the answer can be tried again or changed.
        toast.error(errorMessage(caught))
        setFinishing(false)
        return
      }
    }
    try {
      await completeOnboarding()
    } catch (caught) {
      // Not worth blocking the app over: the worst case is seeing these
      // screens again on the next launch.
      toast.error(errorMessage(caught))
    }
    navigate({ name: 'home' })
  }

  switch (step) {
    case 'welcome':
      return (
        <Panel
          icon
          title="Stop losing your stopping point."
          text="Parked saves where you left off so you can pick up unfinished work without starting over."
        >
          <Button autoFocus onClick={() => setStep('shortcut')}>
            Get started
          </Button>
        </Panel>
      )
    case 'shortcut':
      return (
        <Panel
          title="Keep Parked one shortcut away"
          text={
            initial.trayAvailable
              ? 'Parked waits in the system tray while you work. Use the shortcut whenever you need to park something or pick it back up.'
              : 'Use the shortcut whenever you need to park something or pick it back up.'
          }
        >
          <div className="w-full text-left">
            <ShortcutRow
              shortcut={currentShortcut.value}
              status={currentShortcut.status}
              onChanged={(value) => setCurrentShortcut({ value, status: 'active' })}
            />
          </div>
          {currentShortcut.status !== 'unsupported' && (
            <p className="text-caption text-muted-foreground">
              To use a different combination, click the shortcut and press the new keys.
            </p>
          )}
          <Button className="mt-2" onClick={() => setStep('startup')}>
            Continue
          </Button>
        </Panel>
      )
    case 'startup':
      return (
        <Panel
          title={
            isWindows
              ? 'Would you like Parked to start when Windows starts?'
              : 'Would you like Parked to start when you sign in?'
          }
          text={
            initial.trayAvailable
              ? 'It starts in the system tray, so the shortcut works as soon as you sign in. You can change this later in Settings.'
              : 'Parked opens as soon as you sign in. You can change this later in Settings.'
          }
        >
          <div className="flex gap-2">
            <Button variant="outline" disabled={finishing} onClick={() => finish(true)}>
              Yes
            </Button>
            <Button autoFocus disabled={finishing} onClick={() => finish(false)}>
              No
            </Button>
          </div>
        </Panel>
      )
  }
}

type PanelProps = {
  icon?: boolean
  title: string
  text: string
  children: ReactNode
}

function Panel({ icon, title, text, children }: PanelProps) {
  return (
    <section className="flex flex-1 flex-col items-center justify-center px-6 py-16">
      <div className="flex w-full max-w-lg flex-col items-center gap-3 text-center">
        {icon && (
          <Icon name="pin" className="mb-2 size-12 text-[48px] text-accent-text" />
        )}
        <h1 className="text-title text-balance">{title}</h1>
        <p className="text-muted-foreground text-pretty">{text}</p>
        <div className="mt-3 flex w-full flex-col items-center gap-3">{children}</div>
      </div>
    </section>
  )
}
