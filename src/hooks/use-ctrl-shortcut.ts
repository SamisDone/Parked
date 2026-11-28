import { useEffect, useRef } from 'react'

// A shortcut on the screen behind an open dialog would act on something the
// user cannot see.
export function isDialogOpen(): boolean {
  return document.querySelector('[role="dialog"], [role="alertdialog"]') !== null
}

// Ctrl plus a letter. Combinations with Alt are skipped because Windows
// reports AltGr as Ctrl+Alt, and AltGr types characters on many layouts.
// The browser's own action for the key, such as Ctrl+N opening a window, is
// always suppressed while the hook is mounted.
export function useCtrlShortcut(key: string, onPress: () => void) {
  const onPressRef = useRef(onPress)
  useEffect(() => {
    onPressRef.current = onPress
  })

  useEffect(() => {
    function handle(event: KeyboardEvent) {
      if (!event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) {
        return
      }
      if (event.key.toLowerCase() !== key) {
        return
      }
      event.preventDefault()
      if (!event.repeat && !isDialogOpen()) {
        onPressRef.current()
      }
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  }, [key])
}
