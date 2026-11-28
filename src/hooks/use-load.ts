import { useCallback, useEffect, useState } from 'react'

import { errorMessage } from '@/lib/api'

type LoadState<T> = { data: T | null; error: string | null }

// `load` must keep the same identity between renders (a module function or a
// useCallback), otherwise every render would trigger a new request.
export function useLoad<T>(load: () => Promise<T>) {
  const [state, setState] = useState<LoadState<T>>({ data: null, error: null })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    // A response that arrives after a newer request started (or after the
    // screen closed) is stale and must not overwrite the current state.
    let stale = false
    load().then(
      (data) => {
        if (!stale) setState({ data, error: null })
      },
      (error: unknown) => {
        if (!stale) setState({ data: null, error: errorMessage(error) })
      },
    )
    return () => {
      stale = true
    }
  }, [load, attempt])

  const reload = useCallback(() => setAttempt((current) => current + 1), [])

  return { ...state, reload }
}
