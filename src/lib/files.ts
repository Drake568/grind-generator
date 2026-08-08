import type { Quest, Settings, Tier } from '../types'

export interface QuestFile {
  /** Stable id used in routes and as a React key: 'daily', 'week-2'. */
  id: string
  fileName: string
  label: string
  tier: Tier
  week?: number
}

/**
 * The server only reads daily and weekly quest files, so marathon quests ride
 * along at the top of week 1. They keep their own tier, ids (`mar_1`) and
 * template — only the file they land in is shared.
 */
export const MARATHON_HOST_WEEK = 1

export function fileIdFor(tier: Tier, week?: number): string {
  if (tier === 'daily') return 'daily'
  if (tier === 'marathon') return `week-${MARATHON_HOST_WEEK}`
  return `week-${week ?? 1}`
}

export function questFiles(settings: Settings): QuestFile[] {
  const weeks = Array.from({ length: Math.max(1, settings.weekCount) }, (_, i) => i + 1)
  return [
    { id: 'daily', fileName: 'daily-quests.yml', label: 'Daily', tier: 'daily' as Tier },
    ...weeks.map((week) => ({
      id: `week-${week}`,
      fileName: `week-${week}-quests.yml`,
      label: `Week ${week}`,
      tier: 'weekly' as Tier,
      week,
    })),
  ]
}

export interface Placement {
  /** Matches a QuestFile id for weekly/daily; 'marathon' is its own choice. */
  id: string
  label: string
  tier: Tier
  week?: number
}

/** Everywhere the user picks where a quest goes. Marathon is a tier, not a file. */
export function placements(settings: Settings): Placement[] {
  const files = questFiles(settings)
  return [
    { id: 'daily', label: 'Daily', tier: 'daily' },
    {
      id: 'marathon',
      label: `Marathon (in week ${MARATHON_HOST_WEEK})`,
      tier: 'marathon',
    },
    ...files
      .filter((f) => f.tier === 'weekly')
      .map((f) => ({ id: f.id, label: f.label, tier: f.tier, week: f.week })),
  ]
}

export function placementIdFor(quest: Quest): string {
  if (quest.tier === 'marathon') return 'marathon'
  return fileIdFor(quest.tier, quest.week)
}

/** Quests belonging to a file, marathon ones first in the week that hosts them. */
export function questsInFile(quests: Quest[], file: QuestFile): Quest[] {
  if (file.tier === 'daily') return quests.filter((q) => q.tier === 'daily')
  const weekly = quests.filter((q) => q.tier === 'weekly' && q.week === file.week)
  if (file.week !== MARATHON_HOST_WEEK) return weekly
  return [...quests.filter((q) => q.tier === 'marathon'), ...weekly]
}

export function totalPoints(quests: Quest[]): number {
  return quests
    .filter((q) => q.enabled)
    .reduce(
      (sum, q) =>
        sum +
        (q.steps?.length
          ? q.steps.reduce((s, step) => s + (step.points ?? 0), 0)
          : (q.points ?? 0)),
      0,
    )
}

/** Action-type histogram, most used first. */
export function typeBreakdown(quests: Quest[]): Array<{ type: string; count: number }> {
  const counts = new Map<string, number>()
  for (const quest of quests) {
    if (!quest.enabled) continue
    const type = quest.steps?.length ? 'multi-step' : quest.type
    counts.set(type, (counts.get(type) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count)
}
