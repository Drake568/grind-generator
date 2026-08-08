import { load } from 'js-yaml'
import type { Quest, QuestStep, Tier } from '../../types'
import { extractTitle } from '../naming'

/** Fields we map onto the Quest model; anything else is kept in `extra`. */
const KNOWN_FIELDS = new Set([
  'type', 'variable', 'name', 'required-progress', 'points', 'exclusive',
  'whitelisted-worlds', 'blacklisted-worlds', 'whitelisted-regions',
  'blacklisted-regions', 'complete-commands', 'info', 'steps', 'item',
])

const DIVIDER = /^#\s*─+\s*(.*?)\s*─+\s*$/
const TOP_LEVEL_KEY = /^(?:'[^']*'|"[^"]*"|[\w.$-]+)\s*:/
/** A key with no inline value — how a quest entry and a `quests:` root both look. */
const MAPPING_KEY = /^#?\s*(?:'[^']*'|"[^"]*"|[\w.$-]+)\s*:\s*(?:#.*)?$/
const BARE_ROOT_KEY = /^[A-Za-z_][\w.-]*:\s*$/

/**
 * Quest files come in three shapes: a flat top-level map, one wrapped in a
 * `quests:` root, or one that is simply indented. Strips the wrapper and the
 * shared indent so the rest of the parser only sees flat quest keys.
 */
export function dedentDocument(text: string): string {
  let lines = text.split('\n')

  const first = lines.findIndex((line) => line.trim() !== '')
  if (first >= 0 && BARE_ROOT_KEY.test(lines[first])) {
    lines = [...lines.slice(0, first), ...lines.slice(first + 1)]
  }

  // A quest key sitting at column 0 means the document is already flat.
  if (lines.some((line) => /^\S/.test(line) && MAPPING_KEY.test(line))) return lines.join('\n')

  const indents = lines
    .filter((line) => line.trim() !== '' && line.startsWith(' '))
    .map((line) => line.length - line.trimStart().length)
  if (!indents.length) return lines.join('\n')

  const shared = Math.min(...indents)
  return lines.map((line) => (line.startsWith(' '.repeat(shared)) ? line.slice(shared) : line)).join('\n')
}

interface Segment {
  enabled: boolean
  section?: string
  lines: string[]
}

/**
 * Splits a quest file into per-quest chunks, keeping track of the section
 * dividers and of quests that were commented out. js-yaml throws comments
 * away, so this pass happens on the raw text before anything is loaded.
 */
function splitSegments(text: string): { segments: Segment[]; actionsVersion?: number } {
  const segments: Segment[] = []
  let current: Segment | null = null
  let section: string | undefined
  let actionsVersion: number | undefined

  const flush = () => {
    if (current && current.lines.some((l) => l.trim() !== '')) segments.push(current)
    current = null
  }

  for (const raw of dedentDocument(text).split('\n')) {
    const divider = raw.match(DIVIDER)
    if (divider) {
      flush()
      section = divider[1] || undefined
      continue
    }
    if (raw.trim() === '') {
      // Blank lines only matter inside a block; between blocks they're noise.
      if (current) current.lines.push('')
      continue
    }

    const commented = /^#/.test(raw.trimStart())
    const content = commented ? raw.replace(/^(\s*)#\s?/, '$1') : raw
    const topLevel = /^\S/.test(content) && TOP_LEVEL_KEY.test(content)

    if (topLevel) {
      flush()
      const versionMatch = content.match(/^actions-version:\s*(\d+)/)
      if (versionMatch) {
        actionsVersion = Number(versionMatch[1])
        continue
      }
      current = { enabled: !commented, section, lines: [content] }
      continue
    }

    // A stray comment inside an active quest, or prose above the file: ignore.
    if (!current || current.enabled === commented) continue
    current.lines.push(content)
  }
  flush()
  return { segments, actionsVersion }
}

function asStringArray(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined
  return value.map((v) => (v == null ? '' : String(v)))
}

function splitVariable(value: unknown): {
  variables: string[]
  variableRoot?: Record<string, string>
} {
  if (value == null) return { variables: [] }
  if (typeof value === 'object') {
    const root: Record<string, string> = {}
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) root[k] = String(v)
    return { variables: [], variableRoot: root }
  }
  return {
    variables: String(value)
      .split(/\s+OR\s+/)
      .map((v) => v.trim())
      .filter(Boolean),
  }
}

function parseSteps(value: unknown): QuestStep[] | undefined {
  if (!value || typeof value !== 'object') return undefined
  return Object.values(value as Record<string, Record<string, unknown>>).map((raw) => ({
    type: String(raw.type ?? ''),
    ...splitVariable(raw.variable),
    requiredProgress: raw['required-progress'] as number | undefined,
    points: raw.points as number | undefined,
    info: asStringArray(raw.info) ?? [],
  }))
}

/** Guesses which file a quest came from by its key: '2_7' -> week 2. */
export function inferTier(key: string): { tier: Tier; week?: number } {
  const weekly = key.match(/^(\d+)_\d+$/)
  if (weekly) return { tier: 'weekly', week: Number(weekly[1]) }
  if (/^mar[_-]/i.test(key)) return { tier: 'marathon' }
  return { tier: 'daily' }
}

let uidCounter = 0
const nextUid = () =>
  `q_${Date.now().toString(36)}_${(uidCounter++).toString(36)}_${Math.random().toString(36).slice(2, 7)}`

export interface ParseOptions {
  /** Force every parsed quest into this tier instead of inferring from the key. */
  tier?: Tier
  week?: number
}

export interface ParseResult {
  quests: Quest[]
  actionsVersion?: number
  errors: string[]
}

export function parseFile(text: string, options: ParseOptions = {}): ParseResult {
  const { segments, actionsVersion } = splitSegments(text)
  const quests: Quest[] = []
  const errors: string[] = []

  for (const segment of segments) {
    let doc: unknown
    try {
      doc = load(segment.lines.join('\n'))
    } catch (error) {
      errors.push(
        `Could not parse "${segment.lines[0]?.slice(0, 40)}…": ${(error as Error).message}`,
      )
      continue
    }
    if (!doc || typeof doc !== 'object') continue

    for (const [key, value] of Object.entries(doc as Record<string, unknown>)) {
      if (!value || typeof value !== 'object') continue
      const raw = value as Record<string, unknown>
      // A forced tier places the file's own quests, but `mar_*` keys always
      // stay marathon — they only ride along inside a weekly file.
      const inferred = inferTier(key)
      const placement =
        options.tier && inferred.tier !== 'marathon'
          ? { tier: options.tier, week: options.week }
          : inferred
      const item = (raw.item ?? {}) as Record<string, unknown>
      const extra = Object.fromEntries(
        Object.entries(raw).filter(([field]) => !KNOWN_FIELDS.has(field)),
      )
      const name = String(raw.name ?? key)

      quests.push({
        uid: nextUid(),
        key,
        ...placement,
        enabled: segment.enabled,
        section: segment.section,
        tags: [],
        templated: false,
        type: String(raw.type ?? ''),
        ...splitVariable(raw.variable),
        title: extractTitle(name),
        name,
        requiredProgress: raw['required-progress'] as number | undefined,
        points: raw.points as number | undefined,
        exclusive: raw.exclusive as 'free' | 'premium' | undefined,
        whitelistedWorlds: asStringArray(raw['whitelisted-worlds']),
        blacklistedWorlds: asStringArray(raw['blacklisted-worlds']),
        whitelistedRegions: asStringArray(raw['whitelisted-regions']),
        blacklistedRegions: asStringArray(raw['blacklisted-regions']),
        completeCommands: asStringArray(raw['complete-commands']),
        info: asStringArray(raw.info),
        steps: parseSteps(raw.steps),
        item: {
          material: String(item.material ?? 'paper'),
          name: String(item.name ?? ''),
          lore: asStringArray(item.lore) ?? [],
          customModelData: item['custom-model-data'] as number | undefined,
          enchanted: item.enchanted === true || undefined,
        },
        extra: Object.keys(extra).length ? extra : undefined,
      })
    }
  }

  return { quests, actionsVersion, errors }
}

export { nextUid }
