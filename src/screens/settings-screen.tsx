import { useId, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import { FolderOpen, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

import { LoadError } from '@/components/load-error'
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
import { Button, buttonVariants } from '@/components/ui/button'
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
  setShortcut,
  setTheme,
  type Settings,
  type Theme,
} from '@/lib/api'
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

  function changeTheme(theme: Theme) {
    applyTheme(theme)
    void update('theme', theme, setTheme)
  }

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-8 p-4 sm:p-6">
      <h1 className="text-lg font-semibold">Settings</h1>

      <Group title="General">
        <ToggleRow
          label="Start Parked when Windows starts"
          description="Parked opens in the system tray, ready for the shortcut."
          checked={settings.launchAtStartup}
          onChange={(value) => update('launchAtStartup', value, setLaunchAtStartup)}
        />
        <ToggleRow
          label="Keep running in the tray when the window is closed"
          description="Turn this off to exit Parked when you close its window."
          checked={settings.closeToTray}
          onChange={(value) => update('closeToTray', value, setCloseToTray)}
        />
        <ToggleRow
          label="Hide in the tray when minimized"
          description="The window leaves the taskbar until you open it again."
          checked={settings.minimizeToTray}
          onChange={(value) => update('minimizeToTray', value, setMinimizeToTray)}
        />
      </Group>

      <Group title="Keyboard shortcut">
        <ShortcutRow
          shortcut={settings.shortcut}
          active={settings.shortcutActive}
          onChanged={(shortcut) =>
            setSettings((current) => ({ ...current, shortcut, shortcutActive: true }))
          }
        />
      </Group>

      <Group title="Appearance">
        <div className="flex flex-wrap items-center justify-between gap-3 py-3">
          <p className="text-sm">Theme</p>
          <div role="group" aria-label="Theme" className="flex rounded-lg border p-0.5">
            {THEMES.map((option) => (
              <Button
                key={option.value}
                variant="ghost"
                size="sm"
                aria-pressed={settings.theme === option.value}
                className="h-6 text-muted-foreground aria-pressed:bg-muted aria-pressed:text-foreground"
                onClick={() => changeTheme(option.value)}
              >
                {option.label}
              </Button>
            ))}
          </div>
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
    <section aria-labelledby={id} className="flex flex-col">
      <h2 id={id} className="text-sm font-medium text-muted-foreground">
        {title}
      </h2>
      <div className="divide-y">{children}</div>
    </section>
  )
}

type ToggleRowProps = {
  label: string
  description: string
  checked: boolean
  onChange: (checked: boolean) => void
}

function ToggleRow({ label, description, checked, onChange }: ToggleRowProps) {
  const id = useId()
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <label htmlFor={id} className="text-sm">
          {label}
        </label>
        <p id={`${id}-description`} className="text-xs text-muted-foreground">
          {description}
        </p>
      </div>
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onChange}
        aria-describedby={`${id}-description`}
      />
    </div>
  )
}

const MODIFIER_KEYS = new Set(['Control', 'Alt', 'Shift', 'Meta', 'OS', 'AltGraph'])

// Builds the text the Rust side parses, such as "Ctrl+Shift+P". Key codes are
// used rather than the typed character so the shortcut does not depend on the
// keyboard layout or on Shift.
function shortcutFromEvent(event: KeyboardEvent): string | null {
  if (MODIFIER_KEYS.has(event.key)) {
    return null
  }
  const key = event.code.replace(/^Key/, '').replace(/^Digit/, '')
  const parts = [
    event.ctrlKey && 'Ctrl',
    event.altKey && 'Alt',
    event.shiftKey && 'Shift',
    event.metaKey && 'Super',
    key,
  ]
  return parts.filter(Boolean).join('+')
}

function displayShortcut(shortcut: string): string {
  return shortcut.replace('Super', 'Win').split('+').join(' + ')
}

type ShortcutRowProps = {
  shortcut: string
  active: boolean
  onChanged: (shortcut: string) => void
}

function ShortcutRow({ shortcut, active, onChanged }: ShortcutRowProps) {
  const [recording, setRecording] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const hintId = useId()

  function stopRecording() {
    setRecording(false)
    // The recorder is removed, so focus goes back to the button it replaced.
    requestAnimationFrame(() => buttonRef.current?.focus())
  }

  async function record(event: KeyboardEvent<HTMLDivElement>) {
    const plainTab =
      event.key === 'Tab' && !event.ctrlKey && !event.altKey && !event.metaKey
    if (saving || plainTab) {
      return
    }
    event.preventDefault()
    if (event.key === 'Escape') {
      stopRecording()
      return
    }
    const next = shortcutFromEvent(event)
    if (!next) {
      return
    }
    setSaving(true)
    try {
      await setShortcut(next)
      onChanged(next)
      setError(null)
      stopRecording()
      toast.success('Shortcut changed')
    } catch (caught) {
      // Recording stays on so another combination can be tried right away.
      setError(errorMessage(caught))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-2 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm">Open Parked from anywhere</p>
          <p className="text-xs text-muted-foreground">
            {active
              ? `Press ${displayShortcut(shortcut)} in any app to bring Parked to the front.`
              : `${displayShortcut(shortcut)} is not working because Windows or another app uses it. Choose another shortcut.`}
          </p>
        </div>
        {recording ? (
          // Not a button: Space and Enter would click it and end recording
          // instead of becoming part of the shortcut.
          <div
            ref={(element) => element?.focus()}
            tabIndex={0}
            role="textbox"
            aria-label="New shortcut"
            aria-describedby={hintId}
            className={buttonVariants({
              variant: 'outline',
              size: 'sm',
              className: 'min-w-32 border-ring ring-3 ring-ring/50',
            })}
            onKeyDown={record}
            onBlur={() => setRecording(false)}
          >
            Press keys...
          </div>
        ) : (
          <Button
            ref={buttonRef}
            variant="outline"
            size="sm"
            className="min-w-32"
            aria-label={`Change shortcut, currently ${displayShortcut(shortcut)}`}
            onClick={() => {
              setError(null)
              setRecording(true)
            }}
          >
            {displayShortcut(shortcut)}
          </Button>
        )}
      </div>
      {recording && !error && (
        <p id={hintId} className="text-xs text-muted-foreground">
          Press the new combination, including Ctrl, Alt or Win. Press Esc to cancel.
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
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
      <div className="flex flex-wrap items-center justify-between gap-3 py-3">
        <div className="min-w-0">
          <p className="text-sm">Storage location</p>
          <p className="text-xs break-all text-muted-foreground">{dataDir}</p>
        </div>
        <Button variant="outline" size="sm" onClick={openFolder}>
          <FolderOpen />
          Open folder
        </Button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 py-3">
        <div className="min-w-0">
          <p className="text-sm">Delete all tasks</p>
          <p className="text-xs text-muted-foreground">
            Removes every task and its resource references. Your files and settings are kept.
          </p>
        </div>
        <Button variant="destructive" size="sm" onClick={() => setConfirming(true)}>
          <Trash2 />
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
