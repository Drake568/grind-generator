import { describe, expect, it } from 'vitest'
import { createQuest } from './factory'
import { DEFAULT_SETTINGS, retier } from './templates'
import { parseFile } from './yaml/parse'

type Input = Omit<Parameters<typeof createQuest>[1], 'existingKeys'>

const build = (input: Input) => createQuest(DEFAULT_SETTINGS, { ...input, existingKeys: [] })

describe('generated lore', () => {
  it('reproduces the hand-written /shop sell lore', () => {
    const quest = build({
      tier: 'daily',
      type: 'shopguiplus_sell',
      variables: ['brain_coral_block'],
      title: 'Brain Coral Block Merchant',
      requiredProgress: 32,
      points: 10,
    })

    expect(quest.name).toBe('Daily - Brain Coral Block Merchant')
    expect(quest.item.name).toBe('&a⛏ &lQUEST: &fBrain Coral Block Merchant')
    expect(quest.item.lore).toEqual([
      '',
      '&8■ &7To complete this quest, you must',
      '&7sell &6%required_progress%x Brain Coral Blocks &7at /shop.',
      '&7&o(To bulk sell, you can use /sellgui)',
      '',
      '&aⓘ &lINFORMATION',
      '&8■ &7Points: &f10x',
      '&8■ &7Progress: &a%total_progress%&8/&c%required_progress%',
    ])
  })

  it('reproduces the hand-written world-restricted break lore', () => {
    const quest = build({
      tier: 'daily',
      type: 'block-break',
      variables: ['brain_coral_fan'],
      title: 'Brain Coral Fan Breaker',
      requiredProgress: 64,
      points: 10,
      whitelistedWorlds: ['resource_world', 'spawn'],
    })

    expect(quest.item.lore).toEqual([
      '',
      '&8■ &7To complete this quest, you must',
      '&7break &6%required_progress%x Brain Coral Fans',
      '',
      '&4[&c!&4] &c&oThis quest only works on',
      '&d&oThe Resource World and Zone',
      '',
      '&aⓘ &lINFORMATION',
      '&8■ &7Points: &f10x',
      '&8■ &7Progress: &a%total_progress%&8/&c%required_progress%',
    ])
  })

  it('joins an OR list with the highlight colour', () => {
    const quest = build({
      tier: 'weekly',
      week: 2,
      type: 'kill-mob',
      variables: ['hoglin', 'zoglin'],
      title: 'Nether Beast Hunter',
      requiredProgress: 3000,
      points: 50,
    })

    expect(quest.name).toBe('Week 2 - Nether Beast Hunter')
    expect(quest.item.lore[2]).toBe(
      '&7slay {#F5E027}%required_progress%x Hoglins &7or {#F5E027}Zoglins',
    )
    expect(quest.item.lore).toContain('{#27F5B0}ⓘ &lINFORMATION')
  })

  it('wraps long lists and carries the colour to the next line', () => {
    const quest = build({
      tier: 'daily',
      type: 'block-break',
      variables: ['mycelium', 'rooted_dirt', 'coarse_dirt', 'podzol'],
      title: 'Dirt Digger',
      requiredProgress: 256,
    })

    expect(quest.item.lore.slice(2, 4)).toEqual([
      '&7break &6%required_progress%x Mycelium &7or &6Rooted Dirt &7or &6Coarse Dirt',
      '&7or &6Podzol',
    ])
    // Wrapping happens between phrases, so an "or" is never left dangling.
    expect(quest.item.lore.some((line) => /(^|\s)&7or$/.test(line))).toBe(false)
  })

  it('uses the three-line chat form', () => {
    const quest = build({
      tier: 'daily',
      type: 'chat-stripped',
      variables: ['come join me at /warp grind'],
      title: 'Very Chatty',
      requiredProgress: 1,
    })

    expect(quest.item.lore.slice(1, 4)).toEqual([
      '&8■ &7To complete this quest, you must say',
      '&7▶ &6come join me at /warp grind &7◀',
      '&7in chat.',
    ])
  })

  it('omits the material when the action has no variable', () => {
    const quest = build({ tier: 'daily', type: 'swim', title: 'Swim Champ', requiredProgress: 500 })
    expect(quest.item.lore[2]).toBe('&7swim &6%required_progress%x Blocks')
  })
})

describe('marathon quests', () => {
  it('reproduces the hand-written playtime lore', () => {
    const quest = build({
      tier: 'marathon',
      type: 'playtime',
      title: 'The 70-Hour Hero',
      requiredProgress: 252000,
      points: 200,
      material: 'paper',
    })

    expect(quest.key).toBe('mar_1')
    expect(quest.name).toBe('Marathon - The 70-Hour Hero')
    expect(quest.item.name).toBe('{#FF9E3D}⛏ &lMARATHON QUEST: &f&lThe 70-Hour Hero')
    expect(quest.item.lore).toEqual([
      '',
      '&8■ &7To complete this quest, you must',
      '&7play {#FFD166}%required_progress%x 5-second ticks',
      '',
      '{#FF9E3D}ⓘ &lINFORMATION',
      '&8■ &7Points: &f200x',
      '&8■ &7Progress: &a%total_progress%&8/&c%required_progress%',
    ])
  })

  it.each([
    ['block-break', 'break', 'blocks'],
    ['block-place', 'place', 'blocks'],
    ['sprint', 'sprint', 'Blocks'],
    ['votifier_vote', 'vote', 'times'],
    ['kill-mob', 'slay', 'mobs'],
    ['craft', 'craft', 'items'],
  ])('leaving %s without a variable means "any"', (type, verb, noun) => {
    const quest = build({ tier: 'marathon', type, title: 'Any', requiredProgress: 15000 })
    expect(quest.item.lore[2]).toBe(`&7${verb} {#FFD166}%required_progress%x ${noun}`)
    expect(quest.variables).toEqual([])
  })
})

describe('moving a quest to another file', () => {
  it('regenerates a templated quest for the new tier', () => {
    const daily = build({
      tier: 'daily',
      type: 'block-break',
      variables: ['calcite'],
      title: 'Calcite Miner',
    })
    const moved = retier(daily, 'weekly', 2, DEFAULT_SETTINGS)

    expect(moved.name).toBe('Week 2 - Calcite Miner')
    expect(moved.item.name).toBe('{#27F5B0}⛏ &lQUEST: &f&lCalcite Miner')
    expect(moved.points).toBe(50)
    expect(moved.item.lore).toContain('&8■ &7Points: &f50x')
  })

  it('only fixes the tier prefix on a hand-written quest', () => {
    const [imported] = parseFile(`'2_2':
  type: swim
  name: Week 2 - Ocean Marathoner
  required-progress: 15000
  points: 50
  item:
    material: nautilus_shell
    name: '{#27F5B0}⛏ &lQUEST: &f&lOcean Marathoner'
    lore:
    - '&7swim {#F5E027}%required_progress%x Blocks.'
`).quests
    const moved = retier(imported, 'marathon', undefined, DEFAULT_SETTINGS)

    expect(moved.name).toBe('Marathon - Ocean Marathoner')
    // Hand-written icon and lore are left exactly as the author wrote them.
    expect(moved.item.name).toBe('{#27F5B0}⛏ &lQUEST: &f&lOcean Marathoner')
    expect(moved.item.lore).toEqual(imported.item.lore)
    expect(moved.points).toBe(50)
  })
})
