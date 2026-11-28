import { useEffect, useRef, useState } from 'react'
import { getCurrentWebview } from '@tauri-apps/api/webview'

// Tauri reports files dropped anywhere on the window with their full paths,
// which the browser's own drag events never expose. Returns whether files are
// being dragged over the window right now.
export function useFileDrop(onDrop: (paths: string[]) => void): boolean {
  const [dragging, setDragging] = useState(false)
  // The listener is registered once, so it reads the latest callback from a
  // ref instead of capturing the one from the first render.
  const onDropRef = useRef(onDrop)
  useEffect(() => {
    onDropRef.current = onDrop
  })

  useEffect(() => {
    let unlisten: (() => void) | undefined
    let disposed = false

    getCurrentWebview()
      .onDragDropEvent(({ payload }) => {
        if (payload.type === 'enter') {
          setDragging(payload.paths.length > 0)
        } else if (payload.type === 'leave') {
          setDragging(false)
        } else if (payload.type === 'drop') {
          setDragging(false)
          if (payload.paths.length > 0) {
            onDropRef.current(payload.paths)
          }
        }
      })
      .then(
        (stop) => {
          // The screen may have closed while the listener was registering.
          if (disposed) {
            stop()
          } else {
            unlisten = stop
          }
        },
        (error: unknown) => {
          console.error('Parked could not listen for dropped files', error)
        },
      )

    return () => {
      disposed = true
      unlisten?.()
    }
  }, [])

  return dragging
}
