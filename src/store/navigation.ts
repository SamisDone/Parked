import { create } from 'zustand'

export type ListScreen = 'home' | 'completed'

export type Screen =
  | { name: ListScreen }
  | { name: 'settings' }
  | { name: 'onboarding' }
  | { name: 'create' }
  | { name: 'details'; taskId: string; returnTo: ListScreen }
  | { name: 'edit'; taskId: string; returnTo: ListScreen }

// Screens where switching away would lose what the user is in the middle of:
// a form being typed, or onboarding that has not been finished.
export function isFlowScreen(screen: Screen): boolean {
  return screen.name === 'create' || screen.name === 'edit' || screen.name === 'onboarding'
}

type NavigationState = {
  screen: Screen
  navigate: (screen: Screen) => void
}

export const useNavigation = create<NavigationState>((set) => ({
  screen: { name: 'home' },
  navigate: (screen) => set({ screen }),
}))
