import { create } from 'zustand'

import type { Theme } from '@/lib/api'

// The database is the source of truth, but reading it takes a round trip.
// A copy in local storage lets the first frame use the right theme instead of
// flashing the default one.
const STORAGE_KEY = 'parked-theme'
const THEMES: Theme[] = ['light', 'dark', 'system']

const systemDark = window.matchMedia('(prefers-color-scheme: dark)')

function readCached(): Theme {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return THEMES.find((theme) => theme === value) ?? 'dark'
  } catch {
    return 'dark'
  }
}

function apply(theme: Theme) {
  const dark = theme === 'dark' || (theme === 'system' && systemDark.matches)
  document.documentElement.classList.toggle('dark', dark)
}

type ThemeState = {
  theme: Theme
  setTheme: (theme: Theme) => void
}

export const useTheme = create<ThemeState>((set) => ({
  theme: readCached(),
  setTheme: (theme) => {
    apply(theme)
    try {
      localStorage.setItem(STORAGE_KEY, theme)
    } catch {
      // Without storage the next launch briefly shows the default theme
      // until the saved setting loads; nothing else depends on it.
    }
    set({ theme })
  },
}))

apply(useTheme.getState().theme)

systemDark.addEventListener('change', () => {
  if (useTheme.getState().theme === 'system') {
    apply('system')
  }
})
