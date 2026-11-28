import { useEffect } from 'react'
import { listen } from '@tauri-apps/api/event'

import { useListView } from '@/store/list-view'
import { useNavigation } from '@/store/navigation'

// The tray menu runs in Rust; it shows the window and then asks the page to
// open the screen the item stands for.
export function useTrayActions() {
  useEffect(() => {
    let unlisten: (() => void) | undefined
    let disposed = false

    listen<string>('tray-action', ({ payload }) => {
      const { screen, navigate } = useNavigation.getState()
      // Switching screens from a form would throw away what is being typed.
      if (screen.name === 'create' || screen.name === 'edit') {
        return
      }
      if (payload === 'create') {
        navigate({ name: 'create' })
      } else if (payload === 'parked') {
        const listView = useListView.getState()
        listView.setHomeSearch('')
        listView.setHomeScope('parked')
        navigate({ name: 'home' })
      }
    }).then(
      (stop) => {
        if (disposed) {
          stop()
        } else {
          unlisten = stop
        }
      },
      (error: unknown) => {
        console.error('Parked could not listen for tray actions', error)
      },
    )

    return () => {
      disposed = true
      unlisten?.()
    }
  }, [])
}
