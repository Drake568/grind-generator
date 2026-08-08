import { getAction, verbFor, type VariableKind } from '../data/actions'
import type { Quest, Settings, Tier, TierTemplate } from '../types'
import { visibleLength } from './colors'
import { displayName } from './registry'
import { pluralize, titleize } from './plural'

export const DEFAULT_TEMPLATES: Record<Tier, TierTemplate> = {
  daily: {
    namePattern: 'Daily - {title}',
    itemNamePattern: '&a⛏ &lQUEST: &f{title}',
    highlight: '&6',
    body: '&7',
    accent: '&a',
    defaultPoints: 10,
    defaultRequiredProgress: 128,
  },
  weekly: {
    namePattern: 'Week {week} - {title}',
    itemNamePattern: '{#27F5B0}⛏ &lQUEST: &f&l{title}',
    highlight: '{#F5E027}',
    body: '&7',
    accent: '{#27F5B0}',
    defaultPoints: 50,
    defaultRequiredProgress: 3000,
  },
  marathon: {
    namePattern: 'Marathon - {title}',
    itemNamePattern: '{#FF9E3D}⛏ &lMARATHON QUEST: &f&l{title}',
    highlight: '{#FFD166}',
    body: '&7',
    accent: '{#FF9E3D}',
    defaultPoints: 200,
    defaultRequiredProgress: 15000,
  },
}

export const DEFAULT_SETTINGS: Settings = {
  grindName: 'New Grind',
  weekCount: 3,
  worlds: [
    { id: 'world', label: 'The Overworld' },
    { id: 'world_nether', label: 'The Nether' },
    { id: 'world_the_end', label: 'The End' },
    { id: 'resource_world', label: 'The Resource World' },
    { id: 'spawn', label: 'Zone' },
  ],
  regions: [],
  templates: DEFAULT_TEMPLATES,
  sellHint: '&7&o(To bulk sell, you can use /sellgui)',
  actionsVersion: 2,
}

export { extractTitle } from './naming'

export function buildQuestName(quest: Quest, settings: Settings): string {
  const template = settings.templates[quest.tier]
  return template.namePattern
    .replace('{title}', quest.title)
    .replace('{week}', String(quest.week ?? 1))
}

export function buildItemName(quest: Quest, settings: Settings): string {
  const template = settings.templates[quest.tier]
  const base = template.itemNamePattern.replace('{title}', quest.title)
  // Multi-step quests show their step counter in the item name.
  return quest.steps?.length ? `${base} &7(&e%step%&7/&6%steps%&7)` : base
}

/** What a quest with no `variable:` counts — leaving it off means "any". */
const ANY_NOUN: Partial<Record<VariableKind, string>> = {
  block: 'blocks',
  item: 'items',
  material: 'blocks',
  entity: 'mobs',
  projectile: 'projectiles',
  enchantment: 'enchantments',
}

/** The material/mob names a quest's lore should mention. */
export function loreNoun(quest: Quest): string {
  if (quest.noun) return quest.noun
  const action = getAction(quest.type)
  if (quest.variableRoot?.root) {
    // "carrots{age:7}" -> "Carrots"
    return pluralize(displayName(quest.variableRoot.root.replace(/\{.*\}$/, '')))
  }
  if (!quest.variables.length) {
    return action?.unit ?? (action ? (ANY_NOUN[action.kind] ?? '') : '')
  }
  if (action?.kind === 'text') return quest.variables.map(titleize).join(' or ')
  return quest.variables.map((id) => pluralize(displayName(id))).join('|SPLIT|')
}

const MAX_LINE = 52

const COLOR_TOKEN = /&[0-9a-fA-F]|\{#[0-9a-fA-F]{6}\}|&#[0-9a-fA-F]{6}/g
const STARTS_WITH_COLOR = /^(?:&[0-9a-fA-F]|\{#[0-9a-fA-F]{6}\}|&#[0-9a-fA-F]{6})/

/**
 * Placeholders render as a number in game, so measuring them literally would
 * wrap lines that actually fit.
 */
function renderedLength(text: string): number {
  return visibleLength(text.replace(/%[a-z_]+%/g, '###'))
}

/** The colour in effect at the end of a string, so a wrapped line can resume it. */
function activeColor(text: string): string {
  const tokens = text.match(COLOR_TOKEN)
  return tokens?.at(-1) ?? ''
}

/**
 * Packs pre-built phrases onto lines. Wrapping between phrases rather than
 * between words keeps "&7or &6Podzol" together instead of stranding the "or".
 */
function packLines(segments: string[]): string[] {
  const lines: string[] = []
  let line = ''
  for (const segment of segments) {
    const candidate = line ? `${line} ${segment}` : segment
    if (line && renderedLength(candidate) > MAX_LINE) {
      lines.push(line)
      // A phrase that opens with a colour code stands on its own; otherwise
      // resume whatever colour was active at the break.
      line = STARTS_WITH_COLOR.test(segment) ? segment : activeColor(line) + segment
    } else {
      line = candidate
    }
  }
  if (line) lines.push(line)
  return lines
}

function worldWarning(quest: Quest, settings: Settings): string[] {
  const worlds = quest.whitelistedWorlds ?? []
  if (!worlds.length) return []
  const labels = worlds.map(
    (id) => settings.worlds.find((w) => w.id === id)?.label ?? titleize(id),
  )
  return [
    '',
    '&4[&c!&4] &c&oThis quest only works on',
    `&d&o${labels.join(' and ')}`,
  ]
}

function informationBlock(quest: Quest, template: TierTemplate): string[] {
  const stepPoints = quest.steps?.length ? quest.steps[0]?.points : undefined
  const total = quest.steps?.length
    ? quest.steps.reduce((sum, s) => sum + (s.points ?? 0), 0)
    : (quest.points ?? template.defaultPoints)
  const sameEach = quest.steps?.length
    ? quest.steps.every((s) => s.points === stepPoints)
    : false
  const points = sameEach && stepPoints !== undefined
    ? `&8■ &7Points: &f${total}x &7(${stepPoints}x each)`
    : `&8■ &7Points: &f${total}x`
  return [
    '',
    `${template.accent}ⓘ &lINFORMATION`,
    points,
    '&8■ &7Progress: &a%total_progress%&8/&c%required_progress%',
  ]
}

/** The "you must ..." body, which varies by action shape. */
function objectiveLines(quest: Quest, settings: Settings, template: TierTemplate): string[] {
  const { highlight: hl } = template
  const action = getAction(quest.type)
  const verb = verbFor(quest.type)
  const amount = `${hl}%required_progress%x`

  if (quest.type === 'chat' || quest.type === 'chat-stripped') {
    return [
      '&8■ &7To complete this quest, you must say',
      `&7▶ ${hl}${quest.variables[0] ?? ''} &7◀`,
      '&7in chat.',
    ]
  }

  const nouns = loreNoun(quest).split('|SPLIT|').filter(Boolean)
  // The amount already carries the highlight colour, so the first noun needs
  // no code of its own; every later one reopens after the grey "or".
  const segments = [
    [`&7${verb}`, amount, nouns[0]].filter(Boolean).join(' '),
    ...nouns.slice(1).map((noun) => `&7or ${hl}${noun}`),
  ]
  if (nouns.length) {
    if (quest.type.includes('shopguiplus') || quest.type.includes('economyshopgui')) {
      segments.push('&7at /shop.')
    } else if (/crates?_open|open_(crate|treasure|envoy)/.test(quest.type)) {
      segments.push('&7at &2/crates')
    }
  }

  const lines = ['&8■ &7To complete this quest, you must', ...packLines(segments)]
  if (action?.verb === 'sell' && quest.type.includes('shopguiplus')) lines.push(settings.sellHint)
  return lines
}

function stepLines(quest: Quest, template: TierTemplate): string[] {
  const steps = quest.steps ?? []
  return [
    `${template.accent}&l%steps% Step Quest`,
    ...steps.map((step, i) => `&8■ &7Step #${i + 1}: ${step.info[0] ?? ''}`),
    '',
    '&8■ &aCurrent Quest: %info%',
  ]
}

/** Generates the full lore block for a quest from its tier template. */
export function buildLore(quest: Quest, settings: Settings): string[] {
  const template = settings.templates[quest.tier]
  const body = quest.steps?.length
    ? stepLines(quest, template)
    : objectiveLines(quest, settings, template)
  return ['', ...body, ...worldWarning(quest, settings), ...informationBlock(quest, template)]
}

/** Default `info:` line for one step of a multi-step quest. */
export function buildStepInfo(
  step: Quest['steps'] extends (infer S)[] | undefined ? S : never,
  template: TierTemplate,
): string {
  const verb = verbFor(step.type)
  const nouns = step.variables.map((id) => pluralize(displayName(id)))
  const joined = nouns.join(` &7or ${template.highlight}`)
  const amount = `${template.highlight}${step.requiredProgress ?? 0}x`
  return joined ? `&7${verb} ${amount} ${joined}` : `&7${verb} ${amount}`
}

/** Re-runs name/item-name/lore generation for a templated quest. */
export function applyTemplate(quest: Quest, settings: Settings): Quest {
  if (!quest.templated) return quest
  return {
    ...quest,
    name: buildQuestName(quest, settings),
    item: {
      ...quest.item,
      name: buildItemName(quest, settings),
      lore: buildLore(quest, settings),
    },
  }
}

/**
 * Re-homes a quest into another file. A templated quest is regenerated whole;
 * a hand-written one keeps its icon and lore but still gets the right tier
 * prefix, so a week-2 quest dropped into Marathon doesn't stay "Week 2 - …".
 */
export function retier(quest: Quest, tier: Tier, week: number | undefined, settings: Settings): Quest {
  const moved: Quest = {
    ...quest,
    tier,
    week: tier === 'weekly' ? (week ?? 1) : undefined,
    points: quest.templated ? settings.templates[tier].defaultPoints : quest.points,
  }
  return quest.templated
    ? applyTemplate(moved, settings)
    : { ...moved, name: buildQuestName(moved, settings) }
}
