import type { Quest, Settings, Tier } from '../types'

export interface QuestFile {
  /** Stable id used in routes and as a React key: 'daily', 'week-2'. */
  id: string
  fileName: string
  label: string
  tier: Tier
  week?: number
}

export function fileIdFor(tier: Tier, week?: number): string {
  if (tier === 'daily') return 'daily'
  if (tier === 'marathon') return 'marathon'
  return `week-${week ?? 1}`
}

export function questFiles(settings: Settings): QuestFile[] {
  const weeks = Array.from({ length: Math.max(1, settings.weekCount) }, (_, i) => i + 1)
  return [
    { id: 'daily', fileName: 'daily-quests.yml', label: 'Daily', tier: 'daily' as Tier },
    { id: 'marathon', fileName: 'week-0-quests.yml', label: 'Marathon', tier: 'marathon' as Tier },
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
  /** Matches a QuestFile id. */
  id: string
  label: string
  tier: Tier
  week?: number
}

/** Everywhere the user picks where a quest goes. */
export function placements(settings: Settings): Placement[] {
  return questFiles(settings).map((f) => ({ id: f.id, label: f.label, tier: f.tier, week: f.week }))
}

export function placementIdFor(quest: Quest): string {
  return fileIdFor(quest.tier, quest.week)
}

/** Quests belonging to a file. */
export function questsInFile(quests: Quest[], file: QuestFile): Quest[] {
  if (file.tier === 'daily') return quests.filter((q) => q.tier === 'daily')
  if (file.tier === 'marathon') return quests.filter((q) => q.tier === 'marathon')
  return quests.filter((q) => q.tier === 'weekly' && q.week === file.week)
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
