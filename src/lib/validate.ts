import { getAction } from '../data/actions'
import type { Quest, Settings, ValidationIssue } from '../types'
import { isKnownEntity, isKnownMaterial } from './registry'

const POINTS_IN_LORE = /Points:\s*&f(\d+)x/

function checkVariables(quest: Quest, issues: ValidationIssue[]) {
  const action = getAction(quest.type)
  if (!quest.type) {
    issues.push({ level: 'error', questUid: quest.uid, message: `${quest.key}: no action type set` })
    return
  }
  if (!action) {
    issues.push({
      level: 'warn',
      questUid: quest.uid,
      message: `${quest.key}: "${quest.type}" is not in the action catalog — check the spelling`,
    })
    return
  }

  const hasVariable = quest.variables.length > 0 || !!quest.variableRoot
  if (action.kind === 'none' && hasVariable) {
    issues.push({
      level: 'warn',
      questUid: quest.uid,
      message: `${quest.key}: ${action.id} takes no variable, but one is set`,
    })
  }
  // Leaving the variable off is legal — it means "any block", "any mob", etc.

  const isMaterialKind = ['block', 'item', 'material'].includes(action.kind)
  const isEntityKind = ['entity', 'projectile'].includes(action.kind)
  for (const value of quest.variables) {
    if (isMaterialKind && !isKnownMaterial(value)) {
      issues.push({
        level: 'warn',
        questUid: quest.uid,
        message: `${quest.key}: "${value}" is not a known material`,
      })
    }
    if (isEntityKind && !isKnownEntity(value)) {
      issues.push({
        level: 'warn',
        questUid: quest.uid,
        message: `${quest.key}: "${value}" is not a known entity`,
      })
    }
  }
}

function checkQuest(quest: Quest, settings: Settings, issues: ValidationIssue[]) {
  checkVariables(quest, issues)

  const stepped = !!quest.steps?.length
  if (!stepped && !quest.requiredProgress) {
    issues.push({
      level: 'error',
      questUid: quest.uid,
      message: `${quest.key}: required-progress is missing or zero`,
    })
  }
  if (!stepped && !quest.points) {
    issues.push({ level: 'warn', questUid: quest.uid, message: `${quest.key}: no points set` })
  }

  if (stepped) {
    const total = quest.steps!.reduce((sum, s) => sum + (s.points ?? 0), 0)
    if (quest.points !== undefined && total !== quest.points) {
      issues.push({
        level: 'warn',
        questUid: quest.uid,
        message: `${quest.key}: step points add up to ${total}, quest says ${quest.points}`,
      })
    }
    quest.steps!.forEach((step, i) => {
      if (!step.requiredProgress) {
        issues.push({
          level: 'error',
          questUid: quest.uid,
          message: `${quest.key}: step ${i + 1} has no required-progress`,
        })
      }
    })
  }

  const lore = quest.item.lore.join('\n')
  const lorePoints = lore.match(POINTS_IN_LORE)
  const expected = stepped
    ? quest.steps!.reduce((sum, s) => sum + (s.points ?? 0), 0)
    : quest.points
  if (lorePoints && expected !== undefined && Number(lorePoints[1]) !== expected) {
    issues.push({
      level: 'warn',
      questUid: quest.uid,
      message: `${quest.key}: lore says ${lorePoints[1]} points but the quest gives ${expected}`,
    })
  }
  if (!stepped && quest.requiredProgress && !lore.includes('%required_progress%')) {
    issues.push({
      level: 'warn',
      questUid: quest.uid,
      message: `${quest.key}: lore never shows %required_progress%`,
    })
  }
  if (!quest.item.material) {
    issues.push({ level: 'error', questUid: quest.uid, message: `${quest.key}: icon has no material` })
  } else if (!isKnownMaterial(quest.item.material)) {
    issues.push({
      level: 'warn',
      questUid: quest.uid,
      message: `${quest.key}: icon material "${quest.item.material}" is not a known item`,
    })
  }

  const knownWorlds = new Set(settings.worlds.map((w) => w.id))
  for (const world of [...(quest.whitelistedWorlds ?? []), ...(quest.blacklistedWorlds ?? [])]) {
    if (!knownWorlds.has(world)) {
      issues.push({
        level: 'warn',
        questUid: quest.uid,
        message: `${quest.key}: world "${world}" is not in your world list`,
      })
    }
  }
}

/** Lints one file's worth of quests. */
export function validateFile(quests: Quest[], settings: Settings): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  const seen = new Map<string, Quest>()
  for (const quest of quests) {
    if (seen.has(quest.key)) {
      issues.push({
        level: 'error',
        questUid: quest.uid,
        message: `Duplicate quest id "${quest.key}" — the plugin will only keep one`,
      })
    }
    seen.set(quest.key, quest)
    if (quest.enabled) checkQuest(quest, settings, issues)
  }
  return issues
}

export function countBySeverity(issues: ValidationIssue[]) {
  return {
    errors: issues.filter((i) => i.level === 'error').length,
    warnings: issues.filter((i) => i.level === 'warn').length,
  }
}
