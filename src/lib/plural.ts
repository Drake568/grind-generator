/** Display names that don't take an "s" in quest lore. */
const UNCOUNTABLE = new Set([
  'bamboo', 'sand', 'red sand', 'gravel', 'dirt', 'coarse dirt', 'rooted dirt',
  'string', 'wheat', 'sugar cane', 'leaf litter', 'glass', 'ice', 'blue ice',
  'packed ice', 'netherrack', 'obsidian', 'prismarine', 'quartz', 'redstone',
  'coal', 'calcite', 'tuff', 'clay', 'gunpowder', 'soul sand', 'soul soil',
  'mycelium', 'podzol', 'grass', 'moss', 'snow', 'terracotta', 'wool',
  'nether wart', 'kelp', 'seagrass', 'bone meal', 'glow lichen', 'sculk',
  'amethyst', 'lapis lazuli', 'copper', 'iron', 'gold', 'diamond dust',
])

const IRREGULAR: Record<string, string> = {
  "rabbit's foot": 'Rabbit Feet',
  'book and quill': 'Books & Quills',
  'leaf litter': 'Leaf Litter',
  'block of bamboo': 'Blocks of Bamboo',
  'block of copper': 'Blocks of Copper',
  'block of iron': 'Blocks of Iron',
  'block of gold': 'Blocks of Gold',
  'block of diamond': 'Blocks of Diamond',
  'block of emerald': 'Blocks of Emerald',
  'block of redstone': 'Blocks of Redstone',
  'block of coal': 'Blocks of Coal',
  'block of amethyst': 'Blocks of Amethyst',
  'block of quartz': 'Quartz Blocks',
  'block of raw copper': 'Blocks of Raw Copper',
  'block of raw iron': 'Blocks of Raw Iron',
  'block of raw gold': 'Blocks of Raw Gold',
  'bricks': 'Bricks',
  'nether bricks': 'Nether Bricks',
  'shelf': 'Shelves',
  'loaf': 'Loaves',
}

/**
 * Pluralises a Minecraft display name for lore text: "Brain Coral Fan" ->
 * "Brain Coral Fans". Always overridable per quest in the editor, because no
 * rule set gets every one of 1,600 item names right.
 */
export function pluralize(displayName: string): string {
  const key = displayName.toLowerCase()
  if (IRREGULAR[key]) return IRREGULAR[key]
  if (UNCOUNTABLE.has(key)) return displayName
  // "Brain Coral", "Fire Coral" and friends read as mass nouns in lore.
  if (key.endsWith(' coral')) return displayName
  if (/(s|x|z|ch|sh)$/.test(key)) return `${displayName}es`
  if (/[^aeiou]y$/.test(key)) return `${displayName.slice(0, -1)}ies`
  return `${displayName}s`
}

/** "brain_coral_fan" -> "Brain Coral Fan", for ids missing from the registry. */
export function titleize(id: string): string {
  return id
    .toLowerCase()
    .split(/[_\-\s]+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(' ')
}
