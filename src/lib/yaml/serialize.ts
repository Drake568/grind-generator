import { dump } from 'js-yaml'
import type { Quest, QuestStep } from '../../types'

/**
 * Matches SnakeYAML's output style, which is what BattlePass writes:
 * list items sit flush with their key, strings prefer single quotes.
 * lineWidth -1 keeps long `variable:` lists on one line instead of folding
 * them, which is friendlier to diff and still loads identically.
 */
const DUMP_OPTIONS = {
  seqNoIndent: true,
  lineWidth: -1,
  quoteStyle: 'single',
  indent: 2,
} as const

/** Every quest sits under this key, indented two spaces. */
export const ROOT_KEY = 'quests'

/** Total width of a `# ── Title ──────` divider, matching the hand-written files. */
const DIVIDER_WIDTH = 68

export function sectionDivider(title: string): string {
  const head = `# ── ${title} `
  const dashes = Math.max(3, DIVIDER_WIDTH - [...head].length)
  return head + '─'.repeat(dashes)
}

function stepNode(step: QuestStep): Record<string, unknown> {
  const node: Record<string, unknown> = { type: step.type }
  const variable = variableNode(step.variables, step.variableRoot)
  if (variable !== undefined) node.variable = variable
  if (step.requiredProgress !== undefined) node['required-progress'] = step.requiredProgress
  if (step.points !== undefined) node.points = step.points
  if (step.info.length) node.info = step.info
  return node
}

function variableNode(
  variables: string[],
  root?: Record<string, string>,
): string | Record<string, string> | undefined {
  if (root && Object.keys(root).length) return root
  const values = variables.filter((v) => v.trim() !== '')
  if (!values.length) return undefined
  return values.join(' OR ')
}

/** Builds the plain object that gets dumped, in the field order the files use. */
export function questNode(quest: Quest): Record<string, unknown> {
  const node: Record<string, unknown> = {}
  if (!quest.steps?.length) node.type = quest.type
  const variable = variableNode(quest.variables, quest.variableRoot)
  if (!quest.steps?.length && variable !== undefined) node.variable = variable
  node.name = quest.name
  if (!quest.steps?.length && quest.requiredProgress !== undefined) {
    node['required-progress'] = quest.requiredProgress
  }
  if (!quest.steps?.length && quest.points !== undefined) node.points = quest.points
  if (quest.exclusive) node.exclusive = quest.exclusive
  if (quest.whitelistedWorlds?.length) node['whitelisted-worlds'] = quest.whitelistedWorlds
  if (quest.blacklistedWorlds?.length) node['blacklisted-worlds'] = quest.blacklistedWorlds
  if (quest.whitelistedRegions?.length) node['whitelisted-regions'] = quest.whitelistedRegions
  if (quest.blacklistedRegions?.length) node['blacklisted-regions'] = quest.blacklistedRegions
  if (quest.completeCommands?.length) node['complete-commands'] = quest.completeCommands
  if (quest.info?.length) node.info = quest.info
  if (quest.steps?.length) {
    node.steps = Object.fromEntries(quest.steps.map((s, i) => [String(i + 1), stepNode(s)]))
  }
  for (const [key, value] of Object.entries(quest.extra ?? {})) node[key] = value

  const item: Record<string, unknown> = {
    material: quest.item.material,
    name: quest.item.name,
    lore: quest.item.lore,
  }
  if (quest.item.customModelData !== undefined) {
    item['custom-model-data'] = quest.item.customModelData
  }
  if (quest.item.enchanted) item.enchanted = true
  node.item = item
  return node
}

const indentBlock = (block: string, spaces: number) =>
  block
    .split('\n')
    .map((line) => (line === '' ? line : ' '.repeat(spaces) + line))
    .join('\n')

function commentOut(block: string): string {
  return block
    .split('\n')
    .map((line) => (line === '' ? '#' : `# ${line}`))
    .join('\n')
}

/**
 * Renders one quest, unindented and without its section divider.
 *
 * The key is written by hand rather than dumped, so it is always quoted:
 * SnakeYAML reads YAML 1.1, where a bare `1_1` is the number 11.
 */
export function serializeQuest(quest: Quest): string {
  const key = `'${quest.key.replace(/'/g, "''")}':`
  const block = `${key}\n${indentBlock(dump(questNode(quest), DUMP_OPTIONS).trimEnd(), 2)}`
  return quest.enabled ? block : commentOut(block)
}

export interface SerializeOptions {
  actionsVersion?: number
}

/** Renders a whole quest file: `quests:` root, then `actions-version` at column 0. */
export function serializeFile(quests: Quest[], options: SerializeOptions = {}): string {
  const body: string[] = []
  let section: string | undefined
  for (const quest of quests) {
    if (quest.section && quest.section !== section) body.push(sectionDivider(quest.section))
    section = quest.section
    body.push(serializeQuest(quest))
  }

  const lines = [`${ROOT_KEY}:`]
  if (body.length) lines.push(indentBlock(body.join('\n'), 2))
  lines.push(`actions-version: ${options.actionsVersion ?? 2}`)
  return `${lines.join('\n')}\n`
}
