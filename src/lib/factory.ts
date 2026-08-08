import type { Quest, Settings, Tier } from '../types'
import { nextKey } from './naming'
import { applyTemplate } from './templates'
import { nextUid } from './yaml/parse'
import { displayName } from './registry'

export interface NewQuestInput {
  tier: Tier
  week?: number
  existingKeys: Iterable<string>
  type?: string
  title?: string
  variables?: string[]
  material?: string
  requiredProgress?: number
  points?: number
  section?: string
  whitelistedWorlds?: string[]
}

/** Builds a fully templated quest ready to drop into a file. */
export function createQuest(settings: Settings, input: NewQuestInput): Quest {
  const template = settings.templates[input.tier]
  const variables = input.variables ?? []
  const title =
    input.title ?? (variables[0] ? displayName(variables[0]) : 'New Quest')

  const quest: Quest = {
    uid: nextUid(),
    key: nextKey(input.existingKeys, input.tier, input.week),
    tier: input.tier,
    week: input.tier === 'weekly' ? (input.week ?? 1) : undefined,
    enabled: true,
    section: input.section,
    tags: [],
    templated: true,
    type: input.type ?? 'block-break',
    variables,
    title,
    name: '',
    requiredProgress: input.requiredProgress ?? template.defaultRequiredProgress,
    points: input.points ?? template.defaultPoints,
    whitelistedWorlds: input.whitelistedWorlds,
    item: {
      material: input.material ?? variables[0] ?? 'paper',
      name: '',
      lore: [],
    },
  }
  return applyTemplate(quest, settings)
}
