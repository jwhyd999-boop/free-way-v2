import { create } from 'zustand'

type UIState = {
  quickOpen: boolean
  navOpen: boolean
  editorTaskId: string | null
  editorOpen: boolean
  setQuick: (v: boolean) => void
  setNav: (v: boolean) => void
  openEditor: (id: string | null) => void
  closeEditor: () => void
}

/** UI state only. No user data ever lives here. */
export const useUI = create<UIState>((set) => ({
  quickOpen: false,
  navOpen: false,
  editorTaskId: null,
  editorOpen: false,
  setQuick: (v) => set({ quickOpen: v }),
  setNav: (v) => set({ navOpen: v }),
  openEditor: (id) => set({ editorTaskId: id, editorOpen: true }),
  closeEditor: () => set({ editorTaskId: null, editorOpen: false }),
}))
