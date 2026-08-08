export type Tier = 'daily' | 'weekly' | 'marathon'

export interface QuestStep {
  type: string
  variables: string[]
  variableRoot?: Record<string, string>
  requiredProgress?: number
  points?: number
  info: string[]
}

export interface QuestItem {
  material: string
  name: string
  lore: string[]
  customModelData?: number
  enchanted?: boolean
}

export interface Quest {
  /** Internal id. Never written to YAML. */
  uid: string
  /** The YAML key: '1', '2_7', 'mar_1'. */
  key: string
  tier: Tier
  /** Only set when tier === 'weekly'. */
  week?: number
  /** false -> exported as a commented-out block. */
  enabled: boolean
  /** Comment divider this quest sits under, e.g. "Coral Block Sell". */
  section?: string
  /** Library-only labels for search/filtering. */
  tags: string[]
  /**
   * When true the name/lore are regenerated from the tier template on every
   * edit. Turned off automatically once the user hand-edits them.
   */
  templated: boolean

  type: string
  /** Joined with ' OR ' on export. */
  variables: string[]
  /** For actions whose variable is a sub-map (harvest-crops, brew, ...). */
  variableRoot?: Record<string, string>

  /** Quest name without the tier prefix, e.g. "Copper Smelter". */
  title: string
  /** Full name as written to YAML, e.g. "Daily - Copper Smelter". */
  name: string
  /** Overrides the auto-pluralised material name in generated lore. */
  noun?: string
  requiredProgress?: number
  points?: number
  exclusive?: 'free' | 'premium'
  whitelistedWorlds?: string[]
  blacklistedWorlds?: string[]
  whitelistedRegions?: string[]
  blacklistedRegions?: string[]
  completeCommands?: string[]
  info?: string[]
  steps?: QuestStep[]
  item: QuestItem

  /** Fields we parsed but do not model, echoed back on export. */
  extra?: Record<string, unknown>
}

/** Per-tier look and feel used to generate names and lore. */
export interface TierTemplate {
  /** e.g. "Daily - {title}" */
  namePattern: string
  /** e.g. "&a⛏ &lQUEST: &f{title}" */
  itemNamePattern: string
  /** Colour code applied to numbers and material names in lore. */
  highlight: string
  /** Colour code for ordinary lore body text. */
  body: string
  /** Prefix of the INFORMATION header, e.g. "&a" or "{#27F5B0}". */
  accent: string
  defaultPoints: number
  defaultRequiredProgress: number
}

export interface WorldDef {
  /** World name as the server knows it, e.g. resource_world. */
  id: string
  /** How it reads in lore, e.g. "The Resource World". */
  label: string
}

export interface Settings {
  grindName: string
  weekCount: number
  /** Worlds offered as chips in the editor, with their lore wording. */
  worlds: WorldDef[]
  regions: string[]
  templates: Record<Tier, TierTemplate>
  /** Extra lore line appended to shop-sell quests. */
  sellHint: string
  /** Written as the final line of every file. */
  actionsVersion: number
}

export interface ValidationIssue {
  level: 'error' | 'warn'
  message: string
  questUid?: string
}
