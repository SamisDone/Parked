import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { toast } from 'sonner'

import { Button, buttonVariants } from '@/components/ui/button'
import { errorMessage, setShortcut, type ShortcutStatus } from '@/lib/api'
import { isWindows, superKeyName } from '@/lib/platform'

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
  return shortcut.replace('Super', superKeyName).split('+').join(' + ')
}

function statusText(shortcut: string, status: ShortcutStatus): string {
  switch (status) {
    case 'active':
      return `Press ${displayShortcut(shortcut)} in any app to bring Parked to the front.`
    case 'inUse':
      return `${displayShortcut(shortcut)} is not working because ${
        isWindows ? 'Windows or another app' : 'another app'
      } uses it. Choose another shortcut.`
    case 'unsupported':
      return (
        'Wayland does not let apps listen for shortcuts while another app is in front. ' +
        "To open Parked with a key, add a custom shortcut in your system's keyboard " +
        'settings that runs Parked.'
      )
  }
}

type ShortcutRowProps = {
  shortcut: string
  status: ShortcutStatus
  onChanged: (shortcut: string) => void
}

export function ShortcutRow({ shortcut, status, onChanged }: ShortcutRowProps) {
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
    const plainTab = event.key === 'Tab' && !event.ctrlKey && !event.altKey && !event.metaKey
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
    <div className="flex min-h-17 flex-col justify-center gap-2 rounded-[4px] border border-card-stroke bg-card px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* The text wraps before the button does, so a long shortcut such as
            Ctrl + Alt + Shift + P stays beside it in the narrow onboarding card. */}
        <div className="min-w-0 flex-1 basis-48">
          <p>Open Parked from anywhere</p>
          <p className="text-caption text-muted-foreground">{statusText(shortcut, status)}</p>
        </div>
        {status === 'unsupported' ? null : recording ? (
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
              className: 'min-w-32 border-b-primary bg-control-focus shadow-[inset_0_-1px_0_var(--primary)]',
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
        <p id={hintId} className="text-caption text-muted-foreground">
          Press the new combination, including Ctrl, Alt or {superKeyName}. Press Esc to cancel.
        </p>
      )}
      {error && (
        <p role="alert" className="text-caption text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
