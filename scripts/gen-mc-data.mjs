/**
 * Generates the static Minecraft registries the app searches against.
 *
 *   npm run gen:data             # uses DEFAULT_VERSION
 *   npm run gen:data -- 1.21.8   # pin a different server version
 *
 * Output lands in src/data/ and is committed, so the app has no runtime
 * dependency on minecraft-data and still works fully offline.
 */
import { createRequire } from 'node:module'
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const minecraftData = require('minecraft-data')

const DEFAULT_VERSION = '1.21.11'
const version = process.argv[2] || DEFAULT_VERSION
const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data')

const mcData = minecraftData(version)
if (!mcData) {
  console.error(`Unknown Minecraft version "${version}".`)
  process.exit(1)
}

const COLORS = [
  'white', 'orange', 'magenta', 'light_blue', 'yellow', 'lime', 'pink', 'gray',
  'light_gray', 'cyan', 'purple', 'blue', 'brown', 'green', 'red', 'black',
]

const WOODS = [
  'oak', 'spruce', 'birch', 'jungle', 'acacia', 'dark_oak', 'mangrove',
  'cherry', 'pale_oak', 'bamboo', 'crimson', 'warped',
]

const CORALS = ['tube', 'brain', 'bubble', 'fire', 'horn']

/**
 * Family tags power the Bulk Generator's one-click groups ("all dyes", "all
 * corals"). Matched against the registry id, most specific rule wins the
 * family; colour/wood/coral prefixes are added on top as extra tags.
 */
const FAMILIES = [
  ['dye', (id) => id.endsWith('_dye')],
  ['wool', (id) => id.endsWith('_wool')],
  ['carpet', (id) => id.endsWith('_carpet')],
  ['bed', (id) => id.endsWith('_bed')],
  ['banner', (id) => id.endsWith('_banner')],
  ['candle', (id) => id === 'candle' || id.endsWith('_candle')],
  ['shulker_box', (id) => id.endsWith('shulker_box')],
  ['glazed_terracotta', (id) => id.endsWith('_glazed_terracotta')],
  ['terracotta', (id) => id === 'terracotta'
    || (id.endsWith('_terracotta') && !id.endsWith('_glazed_terracotta'))],
  ['concrete_powder', (id) => id.endsWith('_concrete_powder')],
  ['concrete', (id) => id.endsWith('_concrete')],
  ['stained_glass_pane', (id) => id.endsWith('_stained_glass_pane')],
  ['stained_glass', (id) => id.endsWith('_stained_glass')],
  ['coral_block', (id) => id.endsWith('_coral_block')],
  ['coral_fan', (id) => id.endsWith('_coral_fan') || id.endsWith('_coral_wall_fan')],
  ['coral', (id) => id.endsWith('_coral')],
  ['ore', (id) => id.endsWith('_ore')],
  ['raw_block', (id) => id.startsWith('raw_') && id.endsWith('_block')],
  ['ingot', (id) => id.endsWith('_ingot') || id === 'copper_ingot'],
  ['log', (id) => id.endsWith('_log') || id === 'crimson_stem' || id === 'warped_stem'],
  ['wood', (id) => id.endsWith('_wood') || id.endsWith('_hyphae')],
  ['planks', (id) => id.endsWith('_planks')],
  ['slab', (id) => id.endsWith('_slab')],
  ['stairs', (id) => id.endsWith('_stairs')],
  ['wall', (id) => id.endsWith('_wall')],
  ['fence_gate', (id) => id.endsWith('_fence_gate')],
  ['fence', (id) => id.endsWith('_fence')],
  ['door', (id) => id.endsWith('_door')],
  ['trapdoor', (id) => id.endsWith('_trapdoor')],
  ['button', (id) => id.endsWith('_button')],
  ['pressure_plate', (id) => id.endsWith('_pressure_plate')],
  ['sign', (id) => id.endsWith('_sign')],
  ['boat', (id) => id.endsWith('_boat') || id.endsWith('_raft')],
  ['sapling', (id) => id.endsWith('_sapling') || id.endsWith('_propagule')],
  ['leaves', (id) => id.endsWith('_leaves')],
  ['spawn_egg', (id) => id.endsWith('_spawn_egg')],
  ['music_disc', (id) => id.startsWith('music_disc')],
  ['smithing_template', (id) => id.endsWith('_smithing_template')],
  ['armor_trim', (id) => id.endsWith('_armor_trim_smithing_template')],
  ['potion', (id) => id.endsWith('potion')],
  ['bricks', (id) => id.endsWith('bricks') || id.endsWith('_brick')],
  ['copper_block', (id) => /^(?:(?:exposed|weathered|oxidized)_)?(?:chiseled_|cut_)?copper(?:_block)?$/.test(id)],
  ['froglight', (id) => id.endsWith('_froglight')],
  ['amethyst', (id) => id.includes('amethyst')],
  ['mushroom', (id) => id.includes('mushroom')],
  ['crop', (id) => ['wheat', 'carrots', 'potatoes', 'beetroots', 'nether_wart',
    'melon_stem', 'pumpkin_stem', 'cocoa', 'sweet_berry_bush', 'torchflower_crop',
    'pitcher_crop'].includes(id)],
]

function tagsFor(id) {
  const tags = []
  for (const [tag, test] of FAMILIES) {
    if (test(id)) tags.push(tag)
  }
  const color = COLORS.filter((c) => id.startsWith(`${c}_`)).sort((a, b) => b.length - a.length)[0]
  if (color) tags.push(`color:${color}`)
  const wood = WOODS.find((w) => id.startsWith(`${w}_`))
  if (wood) tags.push(`wood:${wood}`)
  const coral = CORALS.find((c) => id.startsWith(`${c}_`))
  if (coral) tags.push(`coral:${coral}`)
  return tags
}

// A "material" is anything nameable in a quest: every item plus every block
// (some blocks, e.g. wall fans and crops, have no item form but are valid
// block-break variables).
const materials = new Map()
const add = (entry, kind) => {
  const found = materials.get(entry.name)
  if (found) {
    found[kind] = 1
    return
  }
  materials.set(entry.name, {
    id: entry.name,
    name: entry.displayName,
    item: kind === 'item' ? 1 : 0,
    block: kind === 'block' ? 1 : 0,
    tags: tagsFor(entry.name),
  })
}
for (const item of mcData.itemsArray) add(item, 'item')
for (const block of mcData.blocksArray) {
  if (block.name === 'air' || block.name.endsWith('_air')) continue
  add(block, 'block')
}

const entities = mcData.entitiesArray
  .filter((e) => e.type !== 'player')
  .map((e) => ({
    id: e.name,
    name: e.displayName,
    type: e.type,
    category: e.category,
  }))

const enchantments = mcData.enchantmentsArray.map((e) => ({
  id: e.name,
  name: e.displayName,
  maxLevel: e.maxLevel,
  category: e.category,
}))

const write = (file, data) => {
  const path = join(outDir, file)
  writeFileSync(path, `${JSON.stringify(data)}\n`)
  console.log(`${file}: ${Array.isArray(data.entries) ? data.entries.length : 0} entries`)
}

mkdirSync(outDir, { recursive: true })
write('materials.json', {
  version,
  entries: [...materials.values()].sort((a, b) => a.id.localeCompare(b.id)),
})
write('entities.json', { version, entries: entities })
write('enchantments.json', { version, entries: enchantments })
