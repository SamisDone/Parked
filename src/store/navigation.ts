import { create } from 'zustand'

export type ListScreen = 'home' | 'completed'

export type Screen =
  | { name: ListScreen }
  | { name: 'settings' }
  | { name: 'create' }
  | { name: 'details'; taskId: string; returnTo: ListScreen }
  | { name: 'edit'; taskId: string; returnTo: ListScreen }

type NavigationState = {
  screen: Screen
  navigate: (screen: Screen) => void
}

export const useNavigation = create<NavigationState>((set) => ({
  screen: { name: 'home' },
  navigate: (screen) => set({ screen }),
}))
