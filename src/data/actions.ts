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
  { id: 'advancedenchantments_enchant', label: 'Apply enchant', group: 'external', plugin: 'AdvancedEnchantments', kind: 'root', optional: true, verb: 'apply', hint: 'root: enchant name; supports level' },
  { id: 'advancedmobs_kill-mob', label: 'Kill mob', group: 'external', plugin: 'AdvancedMobs', kind: 'entity', verb: 'slay' },
  { id: 'advancedspawners_kill', label: 'Kill spawner mob', group: 'external', plugin: 'AdvancedSpawners', kind: 'none', verb: 'slay' },
  { id: 'askyblock_create_island', label: 'Create island', group: 'external', plugin: 'ASkyBlock', kind: 'text', optional: true, hint: 'Island schematic name' },
  { id: 'askyblock_create_warp', label: 'Create warp', group: 'external', plugin: 'ASkyBlock', kind: 'none' },
  { id: 'auctionhouse_kludge_buy', label: 'Buy from AH', group: 'external', plugin: 'AuctionHouse', kind: 'item', verb: 'buy', hint: 'Progress = amount' },
  { id: 'auctionhouse_kludge_buy_singular', label: 'Buy from AH (per listing)', group: 'external', plugin: 'AuctionHouse', kind: 'item', verb: 'buy', hint: 'Progress = 1 per purchase' },
  { id: 'auctionhouse_kludge_list', label: 'List on AH', group: 'external', plugin: 'AuctionHouse', kind: 'item', verb: 'list', hint: 'Progress = amount' },
  { id: 'auctionhouse_kludge_list_singular', label: 'List on AH (per listing)', group: 'external', plugin: 'AuctionHouse', kind: 'item', verb: 'list', hint: 'Progress = 1 per listing' },
  { id: 'auctionhouse_kludge_profit', label: 'AH profit', group: 'external', plugin: 'AuctionHouse', kind: 'item', verb: 'earn', hint: 'Progress = profit' },
  { id: 'auctionhouse_kludge_sell', label: 'Sell on AH', group: 'external', plugin: 'AuctionHouse', kind: 'item', verb: 'sell', hint: 'Progress = amount' },
  { id: 'auctionhouse_kludge_sell_singular', label: 'Sell on AH (per sale)', group: 'external', plugin: 'AuctionHouse', kind: 'item', verb: 'sell', hint: 'Progress = 1 per sale' },
  { id: 'auctionhouse_kludge_spend', label: 'AH spend', group: 'external', plugin: 'AuctionHouse', kind: 'item', verb: 'spend', hint: 'Progress = cost' },
  { id: 'autosell_break', label: 'Autosell break', group: 'external', plugin: 'AutoSell', kind: 'block', verb: 'break' },
  { id: 'bedwars1058_break_beds', label: 'Break beds', group: 'external', plugin: 'BedWars1058', kind: 'text', verb: 'break', hint: 'Team name' },
  { id: 'bedwars1058_buy_items', label: 'Buy items', group: 'external', plugin: 'BedWars1058', kind: 'none', verb: 'buy' },
  { id: 'bedwars1058_buy_upgrades', label: 'Buy upgrades', group: 'external', plugin: 'BedWars1058', kind: 'none', verb: 'buy' },
  { id: 'bedwars1058_kill_players', label: 'Kill players', group: 'external', plugin: 'BedWars1058', kind: 'text', verb: 'kill', hint: 'Death cause: UNKNOWN, EXPLOSION, VOID, PVP, PLAYER_SHOOT' },
  { id: 'buildbattle_finish', label: 'Finish a build', group: 'external', plugin: 'BuildBattle', kind: 'text', optional: true, hint: 'Map name' },
  { id: 'buildbattle_join', label: 'Join a game', group: 'external', plugin: 'BuildBattle', kind: 'text', optional: true, hint: 'Map name' },
  { id: 'buildbattle_play', label: 'Play a game', group: 'external', plugin: 'BuildBattle', kind: 'text', optional: true, hint: 'Map name' },
  { id: 'chatreaction_win', label: 'Win a chat reaction', group: 'external', plugin: 'ChatReaction', kind: 'none', verb: 'win' },
  { id: 'chestshop_buy', label: 'Buy at a chest shop', group: 'external', plugin: 'ChestShop', kind: 'root', optional: true, verb: 'buy', hint: 'root: shop owner; supports item' },
  { id: 'chestshop_create', label: 'Create a chest shop', group: 'external', plugin: 'ChestShop', kind: 'none', verb: 'create' },
  { id: 'chestshop_destroy', label: 'Destroy a chest shop', group: 'external', plugin: 'ChestShop', kind: 'none', verb: 'destroy' },
  { id: 'chestshop_profit', label: 'Chest shop profit', group: 'external', plugin: 'ChestShop', kind: 'text', optional: true, verb: 'earn', hint: 'Client name; progress = profit' },
  { id: 'chestshop_sell', label: 'Sell at a chest shop', group: 'external', plugin: 'ChestShop', kind: 'root', optional: true, verb: 'sell', hint: 'root: client; supports item' },
  { id: 'chestshop_spend', label: 'Chest shop spend', group: 'external', plugin: 'ChestShop', kind: 'text', optional: true, verb: 'spend', hint: 'Shop owner name; progress = cost' },
  { id: 'citizens_click', label: 'Click an NPC', group: 'external', plugin: 'Citizens', kind: 'text', verb: 'click', hint: 'NPC name' },
  { id: 'citizens_damage', label: 'Damage an NPC', group: 'external', plugin: 'Citizens', kind: 'text', verb: 'damage', hint: 'NPC name' },
  { id: 'citizens_kill', label: 'Kill an NPC', group: 'external', plugin: 'Citizens', kind: 'text', verb: 'kill', hint: 'NPC name' },
  { id: 'clans_create', label: 'Create a clan', group: 'external', plugin: 'Clans', kind: 'none' },
  { id: 'clans_join', label: 'Join a clan', group: 'external', plugin: 'Clans', kind: 'none' },
  { id: 'cluescrolls_complete_clue', label: 'Complete a clue', group: 'external', plugin: 'ClueScrolls', kind: 'text', hint: 'Clue type' },
  { id: 'cluescrolls_complete_scroll', label: 'Complete a scroll', group: 'external', plugin: 'ClueScrolls', kind: 'text', hint: 'Tier type' },
  { id: 'cratereloaded_open', label: 'Open a crate', group: 'external', plugin: 'CrateReloaded', kind: 'text', verb: 'open', hint: 'Crate name' },
  { id: 'cratesplus_open', label: 'Open a crate', group: 'external', plugin: 'CratesPlus', kind: 'text', verb: 'open', hint: 'Crate name' },
  { id: 'crazycrates_open', label: 'Open a crate', group: 'external', plugin: 'CrazyCrates', kind: 'text', verb: 'open', hint: 'Crate name' },
  { id: 'crazyenvoy_open_envoy', label: 'Open an envoy', group: 'external', plugin: 'CrazyEnvoy', kind: 'text', verb: 'open', hint: 'Tier name' },
  { id: 'crazyenvoy_use_flare', label: 'Use a flare', group: 'external', plugin: 'CrazyEnvoy', kind: 'none', verb: 'use' },
  { id: 'discordminecraft_link', label: 'Link Discord', group: 'external', plugin: 'DiscordMinecraft', kind: 'none', verb: 'link' },
  { id: 'economyshopgui_buy', label: 'Buy at /shop', group: 'external', plugin: 'EconomyShopGUI', kind: 'item', verb: 'buy' },
  { id: 'economyshopgui_sell', label: 'Sell at /shop', group: 'external', plugin: 'EconomyShopGUI', kind: 'item', verb: 'sell' },
  { id: 'excellentcrates_open', label: 'Open a crate', group: 'external', plugin: 'ExcellentCrates', kind: 'text', verb: 'open', hint: 'Crate name, e.g. vote_party_crate' },
  { id: 'factionsuuid_kill_enemy', label: 'Kill a faction enemy', group: 'external', plugin: 'FactionsUUID', kind: 'none', verb: 'kill' },
  { id: 'jobs_gain_exp', label: 'Gain job XP', group: 'external', plugin: 'Jobs', kind: 'text', verb: 'earn', hint: 'Job name; progress = exp' },
  { id: 'jobs_join', label: 'Join a job', group: 'external', plugin: 'Jobs', kind: 'text', verb: 'join', hint: 'Job name' },
  { id: 'jobs_level_up', label: 'Level up a job', group: 'external', plugin: 'Jobs', kind: 'text', verb: 'reach', hint: 'Job name; progress = level' },
  { id: 'koth_capture', label: 'Capture a KOTH', group: 'external', plugin: 'KOTH', kind: 'text', verb: 'capture', hint: 'KOTH name; progress = seconds' },
  { id: 'koth_win_cap', label: 'Win a KOTH', group: 'external', plugin: 'KOTH', kind: 'text', verb: 'win', hint: 'KOTH name' },
  { id: 'lands_claim_chunk', label: 'Claim a chunk', group: 'external', plugin: 'Lands', kind: 'none', verb: 'claim' },
  { id: 'lands_create', label: 'Create a land', group: 'external', plugin: 'Lands', kind: 'none' },
  { id: 'lands_disband', label: 'Disband a land', group: 'external', plugin: 'Lands', kind: 'none' },
  { id: 'lands_invited', label: 'Get invited to a land', group: 'external', plugin: 'Lands', kind: 'none' },
  { id: 'lands_join', label: 'Join a land', group: 'external', plugin: 'Lands', kind: 'none' },
  { id: 'lands_leave', label: 'Leave a land', group: 'external', plugin: 'Lands', kind: 'none' },
  { id: 'lobbypresents_find', label: 'Find a present', group: 'external', plugin: 'LobbyPresents', kind: 'text', verb: 'find', hint: 'Present ID' },
  { id: 'mbedwars_break_bed', label: 'Break a bed', group: 'external', plugin: 'MBedWars', kind: 'root', optional: true, verb: 'break', hint: 'root: team; supports arena' },
  { id: 'mbedwars_buy_item', label: 'Buy an item', group: 'external', plugin: 'MBedWars', kind: 'root', optional: true, verb: 'buy', hint: 'root: item; supports arena' },
  { id: 'mbedwars_join_arena', label: 'Join an arena', group: 'external', plugin: 'MBedWars', kind: 'root', optional: true, verb: 'join', hint: 'root: team; supports cause' },
  { id: 'mbedwars_kill', label: 'Kill a player', group: 'external', plugin: 'MBedWars', kind: 'root', optional: true, verb: 'kill', hint: 'root: team' },
  { id: 'mbedwars_stat_change', label: 'Change a stat', group: 'external', plugin: 'MBedWars', kind: 'root', optional: true, hint: 'root: stat; supports progress' },
  { id: 'mbedwars_team_eliminate', label: 'Eliminate a team', group: 'external', plugin: 'MBedWars', kind: 'root', optional: true, verb: 'eliminate', hint: 'root: team' },
  { id: 'mcmmo_gain_exp', label: 'Gain McMMO XP', group: 'external', plugin: 'McMMO', kind: 'text', verb: 'earn', hint: 'Skill name' },
  { id: 'mcmmo_level_total_skill', label: 'Reach total skill level', group: 'external', plugin: 'McMMO', kind: 'text', verb: 'reach', hint: 'Skill name' },
  { id: 'mcmmo_level_up_skill', label: 'Level up a skill', group: 'external', plugin: 'McMMO', kind: 'text', verb: 'reach', hint: 'Skill name' },
  { id: 'mmocore_gain_exp', label: 'Gain MMOCore XP', group: 'external', plugin: 'MMOCore', kind: 'text', verb: 'earn', hint: 'Skill type name, e.g. ARCHERY' },
  { id: 'mmocore_level_up_skill', label: 'Level up a skill', group: 'external', plugin: 'MMOCore', kind: 'text', verb: 'reach', hint: 'Skill type name' },
  { id: 'moneyhunters_gain_exp', label: 'Gain job XP', group: 'external', plugin: 'MoneyHunters', kind: 'text', verb: 'earn', hint: 'Job name; progress = exp' },
  { id: 'moneyhunters_level_up', label: 'Level up a job', group: 'external', plugin: 'MoneyHunters', kind: 'text', verb: 'reach', hint: 'Job name; progress = level' },
  { id: 'mythicmobs_kill_mob', label: 'Kill a MythicMob', group: 'external', plugin: 'MythicMobs', kind: 'text', verb: 'slay', hint: 'Mob type name' },
  { id: 'placeholderapi_integer', label: 'PlaceholderAPI (integer)', group: 'external', plugin: 'PlaceholderAPI', kind: 'none', hint: 'Use type placeholderapi_integer_<PLACEHOLDER>' },
  { id: 'placeholderapi_match', label: 'PlaceholderAPI (match)', group: 'external', plugin: 'PlaceholderAPI', kind: 'text', hint: 'Use type placeholderapi_match_<PLACEHOLDER>; variable is the value to match' },
  { id: 'plotsquared_become_trusted', label: 'Become trusted', group: 'external', plugin: 'PlotSquared', kind: 'none' },
  { id: 'plotsquared_claim', label: 'Claim a plot', group: 'external', plugin: 'PlotSquared', kind: 'text', verb: 'claim', hint: '"auto" or "manual"' },
  { id: 'plotsquared_rate', label: 'Rate a plot', group: 'external', plugin: 'PlotSquared', kind: 'none', verb: 'rate' },
  { id: 'plotsquared_teleport', label: 'Teleport to a plot', group: 'external', plugin: 'PlotSquared', kind: 'text', optional: true, hint: 'Plot owner username or "none"' },
  { id: 'plotsquared_trust_player', label: 'Trust a player', group: 'external', plugin: 'PlotSquared', kind: 'none' },
  { id: 'plotsquared_visit', label: 'Visit a plot', group: 'external', plugin: 'PlotSquared', kind: 'text', optional: true, verb: 'visit', hint: 'Plot owner username or "none"' },
  { id: 'procosmetics_buy_cosmetic', label: 'Buy a cosmetic', group: 'external', plugin: 'ProCosmetics', kind: 'text', verb: 'buy', hint: 'Cosmetic type' },
  { id: 'procosmetics_buy_treasure', label: 'Buy a treasure', group: 'external', plugin: 'ProCosmetics', kind: 'text', verb: 'buy', hint: 'Treasure name' },
  { id: 'procosmetics_open_treasure', label: 'Open a treasure', group: 'external', plugin: 'ProCosmetics', kind: 'text', verb: 'open', hint: 'Treasure name' },
  { id: 'procosmetics_spend', label: 'Spend on cosmetics', group: 'external', plugin: 'ProCosmetics', kind: 'text', verb: 'spend', hint: '"treasure-chest" or "cosmetic"; progress = amount' },
  { id: 'rivalharvesterhoes_harvest', label: 'Harvest with a hoe', group: 'external', plugin: 'RivalHarvesterHoes', kind: 'root', optional: true, verb: 'harvest', hint: 'root: crop; supports item (hoe)' },
  { id: 'shopguiplus_buy', label: 'Buy at /shop', group: 'external', plugin: 'ShopGUI+', kind: 'item', optional: true, verb: 'buy', hint: 'root: item; supports shop, item-id. Progress = amount' },
  { id: 'shopguiplus_buy_singular', label: 'Buy at /shop (per purchase)', group: 'external', plugin: 'ShopGUI+', kind: 'item', optional: true, verb: 'buy', hint: 'Progress = 1 per purchase' },
  { id: 'shopguiplus_profit', label: '/shop profit', group: 'external', plugin: 'ShopGUI+', kind: 'item', optional: true, verb: 'earn', hint: 'Progress = profit' },
  { id: 'shopguiplus_sell', label: 'Sell at /shop', group: 'external', plugin: 'ShopGUI+', kind: 'item', optional: true, verb: 'sell', hint: 'root: item; supports shop, item-id. Progress = amount' },
  { id: 'shopguiplus_sell_singular', label: 'Sell at /shop (per sale)', group: 'external', plugin: 'ShopGUI+', kind: 'item', optional: true, verb: 'sell', hint: 'Progress = 1 per sale' },
  { id: 'shopguiplus_spend', label: '/shop spend', group: 'external', plugin: 'ShopGUI+', kind: 'item', optional: true, verb: 'spend', hint: 'Progress = cost' },
  { id: 'shopkeepers_open', label: 'Open a shopkeeper', group: 'external', plugin: 'Shopkeepers', kind: 'text', verb: 'open', hint: 'Shopkeeper UUID' },
  { id: 'shopkeepers_trade', label: 'Trade with a shopkeeper', group: 'external', plugin: 'Shopkeepers', kind: 'text', verb: 'trade', hint: 'Shopkeeper UUID' },
  { id: 'superiorskyblock2_create', label: 'Create an island', group: 'external', plugin: 'SuperiorSkyblock2', kind: 'none' },
  { id: 'superiorskyblock2_join', label: 'Join an island', group: 'external', plugin: 'SuperiorSkyblock2', kind: 'none' },
  { id: 'superiorskyblock2_upgrade', label: 'Upgrade an island', group: 'external', plugin: 'SuperiorSkyblock2', kind: 'text', verb: 'upgrade', hint: 'Upgrade name' },
  { id: 'tokenenchant_enchant', label: 'Token enchant', group: 'external', plugin: 'TokenEnchant', kind: 'none', verb: 'enchant' },
  { id: 'tokenenchant_gain', label: 'Gain tokens', group: 'external', plugin: 'TokenEnchant', kind: 'none', verb: 'earn' },
  { id: 'uskyblock_invite', label: 'Invite to island', group: 'external', plugin: 'uSkyBlock', kind: 'none' },
  { id: 'uskyblock_invited', label: 'Get invited to an island', group: 'external', plugin: 'uSkyBlock', kind: 'none' },
  { id: 'uskyblock_island_chat', label: 'Use island chat', group: 'external', plugin: 'uSkyBlock', kind: 'none' },
  { id: 'uskyblock_join', label: 'Join an island', group: 'external', plugin: 'uSkyBlock', kind: 'none' },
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
