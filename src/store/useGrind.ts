import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Quest, Settings, Tier } from '../types'
import { DEFAULT_SETTINGS, applyTemplate, retier } from '../lib/templates'
import { nextKey } from '../lib/naming'
import { nextUid, parseFile } from '../lib/yaml/parse'

export interface GrindState {
  settings: Settings
  /** Quests in the grind being built. Order is export order. */
  quests: Quest[]
  /** Reusable quests, not tied to a file. */
  library: Quest[]

  setSettings: (patch: Partial<Settings>) => void
  addQuest: (quest: Quest) => void
  updateQuest: (uid: string, patch: Partial<Quest>) => void
  removeQuest: (uid: string) => void
  duplicateQuest: (uid: string) => string | undefined
  moveQuest: (uid: string, tier: Tier, week?: number) => void
  reorderQuest: (uid: string, direction: -1 | 1) => void
  renumberFile: (tier: Tier, week?: number) => void
  regenerateAll: () => void

  saveToLibrary: (uid: string) => void
  addLibraryEntries: (uids: string[], tier: Tier, week?: number) => void
  removeFromLibrary: (uid: string) => void
  clearLibrary: () => void

  importText: (
    text: string,
    target: { into: 'grind' | 'library'; tier?: Tier; week?: number },
  ) => { added: number; errors: string[] }
  replaceAll: (state: { settings?: Settings; quests?: Quest[]; library?: Quest[] }) => void
  resetGrind: () => void
}

/** Detaches a quest from its file so it can live in the library. */
function toLibraryEntry(quest: Quest): Quest {
  return { ...quest, uid: nextUid(), section: undefined }
}

export const useGrind = create<GrindState>()(
  persist(
    (set, get) => ({
      settings: DEFAULT_SETTINGS,
      quests: [],
      library: [],

      setSettings: (patch) =>
        set((state) => {
          const settings = { ...state.settings, ...patch }
          return { settings, quests: state.quests.map((q) => applyTemplate(q, settings)) }
        }),

      addQuest: (quest) => set((state) => ({ quests: [...state.quests, quest] })),

      updateQuest: (uid, patch) =>
        set((state) => ({
          quests: state.quests.map((q) =>
            q.uid === uid ? applyTemplate({ ...q, ...patch }, state.settings) : q,
          ),
          library: state.library.map((q) =>
            q.uid === uid ? applyTemplate({ ...q, ...patch }, state.settings) : q,
          ),
        })),

      removeQuest: (uid) => set((state) => ({ quests: state.quests.filter((q) => q.uid !== uid) })),

      duplicateQuest: (uid) => {
        const state = get()
        const source = state.quests.find((q) => q.uid === uid)
        if (!source) return undefined
        const copy: Quest = {
          ...source,
          uid: nextUid(),
          key: nextKey(state.quests.map((q) => q.key), source.tier, source.week),
        }
        const index = state.quests.findIndex((q) => q.uid === uid)
        const quests = [...state.quests]
        quests.splice(index + 1, 0, copy)
        set({ quests })
        return copy.uid
      },

      moveQuest: (uid, tier, week) =>
        set((state) => ({
          quests: state.quests.map((q) => {
            if (q.uid !== uid) return q
            return {
              ...retier(q, tier, week, state.settings),
              key: nextKey(
                state.quests.filter((o) => o.uid !== uid).map((o) => o.key),
                tier,
                week,
              ),
            }
          }),
        })),

      reorderQuest: (uid, direction) =>
        set((state) => {
          const quests = [...state.quests]
          const index = quests.findIndex((q) => q.uid === uid)
          if (index < 0) return {}
          const quest = quests[index]
          // Move past the neighbour that lives in the same file.
          let target = index + direction
          while (
            target >= 0 &&
            target < quests.length &&
            !(quests[target].tier === quest.tier && quests[target].week === quest.week)
          ) {
            target += direction
          }
          if (target < 0 || target >= quests.length) return {}
          quests.splice(index, 1)
          quests.splice(target, 0, quest)
          return { quests }
        }),

      renumberFile: (tier, week) =>
        set((state) => {
          let n = 1
          return {
            quests: state.quests.map((q) => {
              if (q.tier !== tier || (tier === 'weekly' && q.week !== week)) return q
              const key =
                tier === 'weekly' ? `${week ?? 1}_${n}` : tier === 'marathon' ? `mar_${n}` : String(n)
              n += 1
              return { ...q, key }
            }),
          }
        }),

      regenerateAll: () =>
        set((state) => ({ quests: state.quests.map((q) => applyTemplate(q, state.settings)) })),

      saveToLibrary: (uid) =>
        set((state) => {
          const quest = state.quests.find((q) => q.uid === uid)
          if (!quest) return {}
          const duplicate = state.library.some(
            (q) => q.type === quest.type && q.title === quest.title,
          )
          if (duplicate) return {}
          return { library: [...state.library, toLibraryEntry(quest)] }
        }),

      addLibraryEntries: (uids, tier, week) =>
        set((state) => {
          const quests = [...state.quests]
          for (const uid of uids) {
            const source = state.library.find((q) => q.uid === uid)
            if (!source) continue
            quests.push({
              ...retier(source, tier, week, state.settings),
              uid: nextUid(),
              key: nextKey(quests.map((q) => q.key), tier, week),
            })
          }
          return { quests }
        }),

      removeFromLibrary: (uid) =>
        set((state) => ({ library: state.library.filter((q) => q.uid !== uid) })),

      clearLibrary: () => set({ library: [] }),

      importText: (text, target) => {
        const state = get()
        const result = parseFile(text, { tier: target.tier, week: target.week })
        if (!result.quests.length) return { added: 0, errors: result.errors }
        if (target.into === 'library') {
          set({ library: [...state.library, ...result.quests.map(toLibraryEntry)] })
        } else {
          set({ quests: [...state.quests, ...result.quests] })
        }
        return { added: result.quests.length, errors: result.errors }
      },

      replaceAll: (next) =>
        set((state) => ({
          settings: next.settings ?? state.settings,
          quests: next.quests ?? state.quests,
          library: next.library ?? state.library,
        })),

      resetGrind: () => set({ quests: [] }),
    }),
    {
      name: 'grind-generator',
      version: 1,
      partialize: (state) => ({
        settings: state.settings,
        quests: state.quests,
        library: state.library,
      }),
    },
  ),
)
