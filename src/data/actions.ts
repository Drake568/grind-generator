/**
 * Action catalog, transcribed from https://wiki.advancedplugins.net/actions/actions
 *
 * `kind` decides which input the quest editor renders for `variable:`, and
 * `verb` seeds the generated lore line ("break 128x Calcite").
 */
export type VariableKind =
  | 'none' // action takes no variable
  | 'block' // a block material
  | 'item' // an item material
  | 'material' // either
  | 'entity' // any entity type
  | 'projectile' // projectile entity type
  | 'enchantment'
  | 'root' // sub-map, e.g. `variable: {root: carrots{age:7}}`
  | 'text' // free text (crate name, job, skill, command, message...)

export interface ActionDef {
  id: string
  label: string
  group: 'internal' | 'external'
  plugin?: string
  kind: VariableKind
  /** Variable is accepted but the action still works without one. */
  optional?: boolean
  /** Lore verb, e.g. "break {n}x {items}". */
  verb?: string
  /** Progress counts something other than "times", e.g. blocks travelled. */
  unit?: string
  hint?: string
}

const internal: ActionDef[] = [
  { id: 'block-break', label: 'Break block', group: 'internal', kind: 'block', verb: 'break', hint: 'Block material' },
  { id: 'block-place', label: 'Place block', group: 'internal', kind: 'block', verb: 'place', hint: 'Block material' },
  { id: 'bucket-place', label: 'Empty bucket', group: 'internal', kind: 'item', verb: 'place', hint: 'Bucket material, e.g. lava_bucket' },
  { id: 'brew', label: 'Brew potion', group: 'internal', kind: 'root', optional: true, verb: 'brew', hint: 'Optional root (potion type), isExtended, isUpgraded, item' },
  { id: 'breed', label: 'Breed animals', group: 'internal', kind: 'entity', verb: 'breed', hint: 'Entity type; supports name' },
  { id: 'chat', label: 'Say in chat', group: 'internal', kind: 'text', verb: 'say', hint: 'Message text (lowercase)' },
  { id: 'chat-stripped', label: 'Say in chat (colours stripped)', group: 'internal', kind: 'text', verb: 'say', hint: 'Message text, colour codes removed' },
  { id: 'consume', label: 'Eat / drink', group: 'internal', kind: 'item', verb: 'consume', hint: 'Item material' },
  { id: 'craft', label: 'Craft item', group: 'internal', kind: 'item', verb: 'craft', hint: 'Crafted item material' },
  { id: 'damage-player', label: 'Damage a player', group: 'internal', kind: 'none', verb: 'damage', unit: 'Players' },
  { id: 'enchant', label: 'Enchant (table)', group: 'internal', kind: 'enchantment', verb: 'enchant', hint: 'Enchantment name; supports item, level, cost' },
  { id: 'enchant-all', label: 'Enchant (any method)', group: 'internal', kind: 'enchantment', verb: 'enchant', hint: 'Enchantment name; supports level' },
  { id: 'enchant-anvil', label: 'Enchant (anvil)', group: 'internal', kind: 'enchantment', verb: 'enchant', hint: 'Enchantment name; supports item, level' },
  { id: 'execute-command', label: 'Run command', group: 'internal', kind: 'text', verb: 'run', hint: 'Command text (lowercase)' },
  { id: 'fish', label: 'Fish', group: 'internal', kind: 'item', optional: true, verb: 'catch', hint: 'Caught item material' },
  { id: 'fly', label: 'Fly', group: 'internal', kind: 'none', verb: 'fly', unit: 'Blocks' },
  { id: 'gain-experience', label: 'Gain experience', group: 'internal', kind: 'none', verb: 'gain', unit: 'XP' },
  { id: 'glide', label: 'Glide (elytra)', group: 'internal', kind: 'none', verb: 'glide', unit: 'Blocks' },
  { id: 'harvest-crops', label: 'Harvest crops', group: 'internal', kind: 'root', verb: 'harvest/break', hint: 'root: crop with state, e.g. carrots{age:7}' },
  { id: 'honey-comb-extract', label: 'Extract honeycomb', group: 'internal', kind: 'text', optional: true, verb: 'harvest', hint: 'Bee Nest or Bee Hive' },
  { id: 'honey-extract', label: 'Extract honey', group: 'internal', kind: 'text', optional: true, verb: 'harvest', hint: 'Bee Nest or Bee Hive' },
  { id: 'item-break', label: 'Break an item', group: 'internal', kind: 'item', verb: 'break', hint: 'Item material' },
  { id: 'kill-mob', label: 'Kill mob', group: 'internal', kind: 'entity', verb: 'slay', hint: 'Mob type; supports spawn-reason, custom-name' },
  { id: 'kill-player', label: 'Kill player', group: 'internal', kind: 'text', optional: true, verb: 'kill', hint: 'Name of the killed player' },
  { id: 'left-click', label: 'Left click', group: 'internal', kind: 'none', verb: 'left click', unit: 'times' },
  { id: 'left-click-block', label: 'Left click block', group: 'internal', kind: 'block', verb: 'left click' },
  { id: 'login', label: 'Log in', group: 'internal', kind: 'none', verb: 'log in', unit: 'times' },
  { id: 'milk', label: 'Milk a cow', group: 'internal', kind: 'none', verb: 'milk', unit: 'Cows' },
  { id: 'move', label: 'Move', group: 'internal', kind: 'none', verb: 'travel', unit: 'Blocks' },
  { id: 'playtime', label: 'Playtime', group: 'internal', kind: 'none', verb: 'play', unit: '5-second ticks', hint: '1 progress per 5 seconds. Must be enabled in settings.yml' },
  { id: 'regenerate', label: 'Regenerate health', group: 'internal', kind: 'text', optional: true, verb: 'regenerate', hint: 'Health regain reason' },
  { id: 'ride-mob', label: 'Ride mob', group: 'internal', kind: 'entity', verb: 'ride', hint: 'Entity type' },
  { id: 'right-click', label: 'Right click', group: 'internal', kind: 'none', verb: 'right click', unit: 'times' },
  { id: 'right-click-block', label: 'Right click block', group: 'internal', kind: 'block', verb: 'right click' },
  { id: 'shear', label: 'Shear a sheep', group: 'internal', kind: 'none', verb: 'shear', unit: 'Sheep' },
  { id: 'smelt', label: 'Smelt', group: 'internal', kind: 'item', verb: 'smelt', hint: 'Smelted item material' },
  { id: 'smith', label: 'Smith', group: 'internal', kind: 'item', verb: 'smith', hint: 'Smithed item material' },
  { id: 'sneak', label: 'Sneak', group: 'internal', kind: 'none', verb: 'sneak', unit: 'Blocks', hint: 'Supports isSwimming, isGliding, isFlying, isSneaking, isSprinting' },
  { id: 'sprint', label: 'Sprint', group: 'internal', kind: 'none', verb: 'sprint', unit: 'Blocks' },
  { id: 'swim', label: 'Swim', group: 'internal', kind: 'none', verb: 'swim', unit: 'Blocks' },
  { id: 'tame', label: 'Tame', group: 'internal', kind: 'entity', verb: 'tame', hint: 'Entity type' },
  { id: 'throw-projectile', label: 'Throw projectile', group: 'internal', kind: 'projectile', verb: 'throw', hint: 'Projectile entity type' },
]

const external: ActionDef[] = [
  { id: 'excellentcrates_open', label: 'Open a crate', group: 'external', plugin: 'ExcellentCrates', kind: 'text', verb: 'open', hint: 'Crate name, e.g. vote_party_crate' },
  { id: 'mcmmo_gain_exp', label: 'Gain McMMO XP', group: 'external', plugin: 'McMMO', kind: 'text', verb: 'earn', hint: 'Skill name' },
  { id: 'mcmmo_level_total_skill', label: 'Reach total skill level', group: 'external', plugin: 'McMMO', kind: 'text', verb: 'reach', hint: 'Skill name' },
  { id: 'mcmmo_level_up_skill', label: 'Level up a skill', group: 'external', plugin: 'McMMO', kind: 'text', verb: 'reach', hint: 'Skill name' },
  { id: 'placeholderapi_integer', label: 'PlaceholderAPI (integer)', group: 'external', plugin: 'PlaceholderAPI', kind: 'none', hint: 'Use type placeholderapi_integer_<PLACEHOLDER>' },
  { id: 'placeholderapi_match', label: 'PlaceholderAPI (match)', group: 'external', plugin: 'PlaceholderAPI', kind: 'text', hint: 'Use type placeholderapi_match_<PLACEHOLDER>; variable is the value to match' },
  { id: 'shopguiplus_buy', label: 'Buy at /shop', group: 'external', plugin: 'ShopGUI+', kind: 'item', optional: true, verb: 'buy', hint: 'root: item; supports shop, item-id. Progress = amount' },
  { id: 'shopguiplus_buy_singular', label: 'Buy at /shop (per purchase)', group: 'external', plugin: 'ShopGUI+', kind: 'item', optional: true, verb: 'buy', hint: 'Progress = 1 per purchase' },
  { id: 'shopguiplus_profit', label: '/shop profit', group: 'external', plugin: 'ShopGUI+', kind: 'item', optional: true, verb: 'earn', hint: 'Progress = profit' },
  { id: 'shopguiplus_sell', label: 'Sell at /shop', group: 'external', plugin: 'ShopGUI+', kind: 'item', optional: true, verb: 'sell', hint: 'root: item; supports shop, item-id. Progress = amount' },
  { id: 'shopguiplus_sell_singular', label: 'Sell at /shop (per sale)', group: 'external', plugin: 'ShopGUI+', kind: 'item', optional: true, verb: 'sell', hint: 'Progress = 1 per sale' },
  { id: 'shopguiplus_spend', label: '/shop spend', group: 'external', plugin: 'ShopGUI+', kind: 'item', optional: true, verb: 'spend', hint: 'Progress = cost' },
  { id: 'votifier_vote', label: 'Vote', group: 'external', plugin: 'Votifier', kind: 'none', verb: 'vote', unit: 'times' },
]

export const ACTIONS: ActionDef[] = [...internal, ...external]

export const ACTIONS_BY_ID = new Map(ACTIONS.map((a) => [a.id, a]))

/**
 * PlaceholderAPI actions carry the placeholder in the type itself, so an exact
 * catalog lookup misses them. Falls back to the prefix definition.
 */
export function getAction(type: string): ActionDef | undefined {
  const exact = ACTIONS_BY_ID.get(type)
  if (exact) return exact
  if (type.startsWith('placeholderapi_integer_')) return ACTIONS_BY_ID.get('placeholderapi_integer')
  if (type.startsWith('placeholderapi_match_')) return ACTIONS_BY_ID.get('placeholderapi_match')
  return undefined
}

/** Lore verb for an action, falling back to something readable. */
export function verbFor(type: string): string {
  return getAction(type)?.verb ?? type.replace(/[-_]/g, ' ')
}
