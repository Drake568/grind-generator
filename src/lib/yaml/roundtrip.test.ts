import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { load } from 'js-yaml'
import { describe, expect, it } from 'vitest'
import { dedentDocument, parseFile } from './parse'
import { sectionDivider, serializeFile } from './serialize'
import { questsInFile } from '../files'

const fixture = (name: string) =>
  readFileSync(join(import.meta.dirname, '../../../fixtures', name), 'utf8')

/**
 * Drops comment lines js-yaml can't see and unwraps the `quests:` root, so
 * files written in either shape can be value-compared.
 */
const values = (text: string) => {
  const doc = load(dedentDocument(text.replace(/^\s*#.*$/gm, ''))) as Record<string, unknown>
  return doc
}

const FILES = [
  'daily-quests.sample.yml',
  'week-1-quests.sample.yml',
  'week-2-quests.sample.yml',
]

describe.each(FILES)('%s', (name) => {
  const text = fixture(name)
  const parsed = parseFile(text)

  it('parses without errors', () => {
    expect(parsed.errors).toEqual([])
    expect(parsed.quests.length).toBeGreaterThan(0)
    expect(parsed.actionsVersion).toBe(2)
  })

  it('re-serializes to the same values', () => {
    const out = serializeFile(parsed.quests, { actionsVersion: parsed.actionsVersion })
    expect(values(out)).toEqual(values(text))
  })

  it('is stable across a second round trip', () => {
    const once = serializeFile(parsed.quests, { actionsVersion: 2 })
    const twice = serializeFile(parseFile(once).quests, { actionsVersion: 2 })
    expect(twice).toBe(once)
  })

  it('keeps every quest key, in order', () => {
    // Anchored to the quest indent so nested `steps:` keys don't count.
    const flat = dedentDocument(text)
    const keysIn = [...flat.matchAll(/^(?:# )?'?([\w.$-]+)'?:$/gm)]
      .map((m) => m[1])
      .filter((key) => key !== 'quests')
    expect(parsed.quests.map((q) => q.key)).toEqual(keysIn)
  })

  it('wraps the file in a quests: root with actions-version last', () => {
    const out = serializeFile(parsed.quests, { actionsVersion: 2 })
    const lines = out.trimEnd().split('\n')
    expect(lines[0]).toBe('quests:')
    expect(lines.at(-1)).toBe('actions-version: 2')
    // Everything between the root and the trailer is indented under it.
    for (const line of lines.slice(1, -1)) {
      if (line.trim() !== '') expect(line.startsWith('  ')).toBe(true)
    }
  })
})

describe('daily fixture specifics', () => {
  const parsed = parseFile(fixture('daily-quests.sample.yml'))
  const byKey = (key: string) => parsed.quests.find((q) => q.key === key)!

  it('keeps commented-out quests as disabled', () => {
    expect(byKey('2').enabled).toBe(false)
    expect(byKey('2').type).toBe('swim')
    expect(byKey('83').enabled).toBe(true)
  })

  it('re-comments disabled quests on export', () => {
    const out = serializeFile([byKey('2')], {})
    expect(out).toContain("# '2':")
    expect(out).toContain('#   type: swim')
    expect(out).not.toMatch(/^ *type: swim/m)
  })

  it('assigns section dividers to the quests under them', () => {
    expect(byKey('85').section).toBe('Coral Block Sell (85–89)')
    expect(byKey('95').section).toBe('Coral Fan Break (95–99)')
    expect(byKey('83').section).toBeUndefined()
  })

  it('reproduces divider formatting', () => {
    const original = fixture('daily-quests.sample.yml')
      .split('\n')
      .find((l) => l.includes('Coral Block Sell'))
    expect(sectionDivider('Coral Block Sell (85–89)')).toBe(original)
  })

  it('splits OR variables into a list', () => {
    expect(byKey('104').variables).toEqual(['mycelium', 'rooted_dirt', 'coarse_dirt', 'podzol'])
  })

  it('keeps sub-map variables intact', () => {
    expect(byKey('106').variableRoot).toEqual({ root: 'carrots{age:7}' })
    expect(byKey('106').variables).toEqual([])
  })

  it('infers the daily tier', () => {
    expect(byKey('83').tier).toBe('daily')
  })
})

describe('week 1 fixture specifics', () => {
  const text = fixture('week-1-quests.sample.yml')

  it('unwraps the quests: root', () => {
    expect(dedentDocument(text).split('\n')[0]).toBe('mar_1:')
  })

  it('keeps marathon quests marathon even when the file is forced to a week', () => {
    const { quests } = parseFile(text, { tier: 'weekly', week: 1 })
    const marathon = quests.filter((q) => q.key.startsWith('mar_'))
    const weekly = quests.filter((q) => !q.key.startsWith('mar_'))

    expect(marathon).toHaveLength(5)
    expect(marathon.every((q) => q.tier === 'marathon')).toBe(true)
    expect(weekly.every((q) => q.tier === 'weekly' && q.week === 1)).toBe(true)
  })

  it('keeps marathon quests out of the weekly file and in their own', () => {
    const { quests } = parseFile(text)
    const week1 = { id: 'week-1', fileName: 'week-1-quests.yml', label: 'Week 1', tier: 'weekly' as const, week: 1 }
    const marathon = { id: 'marathon', fileName: 'week-0-quests.yml', label: 'Marathon', tier: 'marathon' as const }

    expect(questsInFile(quests, week1).map((q) => q.key)).not.toContain('mar_1')
    expect(questsInFile(quests, marathon).map((q) => q.key)).toEqual([
      'mar_1',
      'mar_2',
      'mar_3',
      'mar_4',
      'mar_5',
    ])
  })

  it('reads a variable-less quest as "any"', () => {
    const { quests } = parseFile(text)
    const anyBlock = quests.find((q) => q.key === 'mar_2')!
    expect(anyBlock.type).toBe('block-break')
    expect(anyBlock.variables).toEqual([])
  })
})

describe('week fixture specifics', () => {
  const parsed = parseFile(fixture('week-2-quests.sample.yml'))
  const byKey = (key: string) => parsed.quests.find((q) => q.key === key)!

  it('infers week number from the key', () => {
    expect(byKey('2_1').tier).toBe('weekly')
    expect(byKey('2_1').week).toBe(2)
  })

  it('parses multi-step quests', () => {
    const steps = byKey('2_7').steps!
    expect(steps).toHaveLength(2)
    expect(steps[0]).toMatchObject({
      type: 'block-break',
      variables: ['nether_quartz_ore'],
      requiredProgress: 8000,
      points: 25,
    })
    expect(steps[1].info).toEqual(['&7Craft {#F5E027}2000x Quartz Blocks'])
  })

  it('keeps quest-level info lines', () => {
    expect(byKey('2_2').info).toEqual(['&7Slay {#F5E027}1001x Squid &7or {#F5E027}Glow Squid'])
  })

  it('keeps a long OR list on one line', () => {
    const out = serializeFile([byKey('2_4')], {})
    expect(out).toMatch(/^ {4}variable: white_wool OR .*OR black_wool$/m)
  })
})
