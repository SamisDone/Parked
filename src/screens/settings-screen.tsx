import { useId, useState, type MouseEvent, type ReactNode } from 'react'
import { toast } from 'sonner'

import { LoadError } from '@/components/load-error'
import { SelectorBar } from '@/components/selector-bar'
import { ShortcutRow } from '@/components/shortcut-row'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { Switch } from '@/components/ui/switch'
import { useLoad } from '@/hooks/use-load'
import {
  deleteAllTasks,
  errorMessage,
  getSettings,
  openDataFolder,
  setCloseToTray,
  setLaunchAtStartup,
  setMinimizeToTray,
  setTheme,
  type Settings,
  type Theme,
} from '@/lib/api'
import { isWindows } from '@/lib/platform'
import { useTheme } from '@/store/theme'

const THEMES: { value: Theme; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
]

export function SettingsScreen() {
  const { data, error, reload } = useLoad(getSettings)

  if (error) {
    return <LoadError message={error} onRetry={reload} />
  }
  if (!data) {
    return null
  }
  return <SettingsForm initial={data} />
}

function SettingsForm({ initial }: { initial: Settings }) {
  const [settings, setSettings] = useState(initial)
  const applyTheme = useTheme((state) => state.setTheme)

  // Shows the new value straight away and puts the old one back if saving
  // fails, so the switch never claims a state that was not stored.
  async function update<K extends keyof Settings>(
    key: K,
    value: Settings[K],
    save: (value: Settings[K]) => Promise<void>,
  ) {
    const previous = settings[key]
    setSettings((current) => ({ ...current, [key]: value }))
    try {
      await save(value)
    } catch (error) {
      setSettings((current) => ({ ...current, [key]: previous }))
      toast.error(errorMessage(error))
    }
  }

  const canHideOnMinimize = settings.trayAvailable && settings.minimizeReported

  function changeTheme(theme: Theme) {
    applyTheme(theme)
    void update('theme', theme, setTheme)
  }

  return (
    <section className="mx-auto flex w-full max-w-250 flex-col gap-7 px-5 pt-7 pb-9 sm:px-9">
      <h1 className="text-title">Settings</h1>

      <Group title="General">
        <ToggleRow
          label={isWindows ? 'Start Parked when Windows starts' : 'Start Parked when you sign in'}
          description={
            settings.trayAvailable
              ? 'Parked opens in the system tray, ready for the shortcut.'
              : 'Parked opens its window, since your desktop is not showing tray icons.'
          }
          checked={settings.launchAtStartup}
          onChange={(value) => update('launchAtStartup', value, setLaunchAtStartup)}
        />
        {/* Without a tray a hidden window could not be brought back, so the
            backend ignores these options and they show as off. */}
        <ToggleRow
          label="Keep running in the tray when the window is closed"
          description={
            settings.trayAvailable
              ? 'Turn this off to exit Parked when you close its window.'
              : 'Your desktop is not showing tray icons, so closing the window exits Parked. ' +
                'On GNOME, the AppIndicator extension adds them.'
          }
          checked={settings.trayAvailable && settings.closeToTray}
          disabled={!settings.trayAvailable}
          onChange={(value) => update('closeToTray', value, setCloseToTray)}
        />
        <ToggleRow
          label="Hide in the tray when minimized"
          description={
            !settings.trayAvailable
              ? 'Not available while your desktop is not showing tray icons.'
              : !settings.minimizeReported
                ? 'Not available on Wayland, which does not tell apps when their window is minimized.'
                : 'The window leaves the taskbar until you open it again.'
          }
          checked={canHideOnMinimize && settings.minimizeToTray}
          disabled={!canHideOnMinimize}
          onChange={(value) => update('minimizeToTray', value, setMinimizeToTray)}
        />
      </Group>

      <Group title="Keyboard shortcut">
        <ShortcutRow
          shortcut={settings.shortcut}
          status={settings.shortcutStatus}
          onChanged={(shortcut) =>
            setSettings((current) => ({ ...current, shortcut, shortcutStatus: 'active' }))
          }
        />
      </Group>

      <Group title="Appearance">
        <div className="flex min-h-17 flex-wrap items-center justify-between gap-3 rounded-[4px] border border-card-stroke bg-card px-4 py-3">
          <p>Theme</p>
          <SelectorBar label="Theme" options={THEMES} value={settings.theme} onChange={changeTheme} />
        </div>
      </Group>

      <Group title="Data">
        <DataRows dataDir={settings.dataDir} />
      </Group>
    </section>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <h2 id={id} className="text-body-strong">
        {title}
      </h2>
      <div className="flex flex-col gap-1">{children}</div>
    </section>
  )
}

type ToggleRowProps = {
  label: string
  description: string
  checked: boolean
  disabled?: boolean
  onChange: (checked: boolean) => void
}

function ToggleRow({ label, description, checked, disabled, onChange }: ToggleRowProps) {
  const id = useId()
  return (
    <div className="flex min-h-17 items-center justify-between gap-4 rounded-[4px] border border-card-stroke bg-card px-4 py-3">
      <div className="min-w-0">
        <label htmlFor={id}>
          {label}
        </label>
        <p id={`${id}-description`} className="text-caption text-muted-foreground">
          {description}
        </p>
      </div>
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onChange}
        aria-describedby={`${id}-description`}
      />
    </div>
  )
}

function DataRows({ dataDir }: { dataDir: string }) {
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)

  async function openFolder() {
    try {
      await openDataFolder()
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  async function confirmDelete(event: MouseEvent) {
    // Kept open until the delete finishes so a failure shows next to it.
    event.preventDefault()
    setDeleting(true)
    try {
      await deleteAllTasks()
      toast.success('All tasks deleted')
      setConfirming(false)
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <div className="flex min-h-17 flex-wrap items-center justify-between gap-3 rounded-[4px] border border-card-stroke bg-card px-4 py-3">
        <div className="min-w-0">
          <p>Storage location</p>
          <p data-selectable className="text-caption break-all text-muted-foreground">{dataDir}</p>
        </div>
        <Button variant="outline" onClick={openFolder}>
          <Icon name="openFolder" />
          Open folder
        </Button>
      </div>
      <div className="flex min-h-17 flex-wrap items-center justify-between gap-3 rounded-[4px] border border-card-stroke bg-card px-4 py-3">
        <div className="min-w-0">
          <p>Delete all tasks</p>
          <p className="text-caption text-muted-foreground">
            Removes every task and its resource references. Your files and settings are kept.
          </p>
        </div>
        <Button variant="destructive" onClick={() => setConfirming(true)}>
          <Icon name="delete" />
          Delete all tasks
        </Button>
      </div>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete all tasks?</AlertDialogTitle>
            <AlertDialogDescription>
              Every task, including completed ones, will be permanently removed. Files and folders
              you attached are not touched.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" disabled={deleting} onClick={confirmDelete}>
              Delete all tasks
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
