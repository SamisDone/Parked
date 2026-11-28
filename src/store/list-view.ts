import { create } from 'zustand'

import type { SortOrder, TaskScope } from '@/lib/api'

export type HomeScope = Extract<TaskScope, 'unfinished' | 'active' | 'parked'>
export type HomeSort = Extract<SortOrder, 'updated' | 'created' | 'title'>

// Kept outside the screens so a search survives opening a task and coming
// back to the list.
type ListViewState = {
  homeSearch: string
  homeScope: HomeScope
  homeSort: HomeSort
  completedSearch: string
  setHomeSearch: (search: string) => void
  setHomeScope: (scope: HomeScope) => void
  setHomeSort: (sort: HomeSort) => void
  setCompletedSearch: (search: string) => void
}

export const useListView = create<ListViewState>((set) => ({
  homeSearch: '',
  homeScope: 'unfinished',
  homeSort: 'updated',
  completedSearch: '',
  setHomeSearch: (homeSearch) => set({ homeSearch }),
  setHomeScope: (homeScope) => set({ homeScope }),
  setHomeSort: (homeSort) => set({ homeSort }),
  setCompletedSearch: (completedSearch) => set({ completedSearch }),
}))
