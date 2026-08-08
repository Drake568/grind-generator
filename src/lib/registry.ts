import Fuse from 'fuse.js'
import materialsJson from '../data/materials.json'
import entitiesJson from '../data/entities.json'
import enchantmentsJson from '../data/enchantments.json'
import { titleize } from './plural'
import type { VariableKind } from '../data/actions'

export interface Material {
  id: string
  name: string
  /** 1 when the id exists as an item. */
  item: number
  /** 1 when the id exists as a placeable block. */
  block: number
  tags: string[]
}

export interface Entity {
  id: string
  name: string
  type: string
  category: string
}

export interface Enchantment {
  id: string
  name: string
  maxLevel: number
  category: string
}

export const MC_VERSION: string = materialsJson.version
export const MATERIALS: Material[] = materialsJson.entries
export const ENTITIES: Entity[] = entitiesJson.entries
export const ENCHANTMENTS: Enchantment[] = enchantmentsJson.entries

export const MATERIAL_BY_ID = new Map(MATERIALS.map((m) => [m.id, m]))
export const ENTITY_BY_ID = new Map(ENTITIES.map((e) => [e.id, e]))
export const ENCHANTMENT_BY_ID = new Map(ENCHANTMENTS.map((e) => [e.id, e]))

/** Registry display name, falling back to a title-cased id for custom values. */
export function displayName(id: string): string {
  const key = id.toLowerCase()
  return (
    MATERIAL_BY_ID.get(key)?.name ??
    ENTITY_BY_ID.get(key)?.name ??
    ENCHANTMENT_BY_ID.get(key)?.name ??
    titleize(id)
  )
}

export function isKnownMaterial(id: string): boolean {
  return MATERIAL_BY_ID.has(id.toLowerCase())
}

export function isKnownEntity(id: string): boolean {
  return ENTITY_BY_ID.has(id.toLowerCase())
}

const MOB_TYPES = new Set(['mob', 'animal', 'hostile', 'passive', 'ambient', 'living'])

export interface RegistryEntry {
  id: string
  name: string
  /** Small note shown on the right of a search result row. */
  meta?: string
  tags: string[]
}

function materialEntries(kind: 'block' | 'item' | 'material'): RegistryEntry[] {
  return MATERIALS.filter((m) => {
    if (kind === 'block') return m.block === 1
    if (kind === 'item') return m.item === 1
    return true
  }).map((m) => ({
    id: m.id,
    name: m.name,
    meta: m.block && !m.item ? 'block only' : undefined,
    tags: m.tags,
  }))
}

function entityEntries(onlyProjectiles: boolean): RegistryEntry[] {
  return ENTITIES.filter((e) => (onlyProjectiles ? e.type === 'projectile' : MOB_TYPES.has(e.type)))
    .map((e) => ({ id: e.id, name: e.name, meta: e.category, tags: [e.type] }))
}

const ENTRY_CACHE = new Map<string, RegistryEntry[]>()

/** The searchable pool for a given variable kind. */
export function entriesFor(kind: VariableKind): RegistryEntry[] {
  const cached = ENTRY_CACHE.get(kind)
  if (cached) return cached
  let entries: RegistryEntry[]
  switch (kind) {
    case 'block':
    case 'item':
    case 'material':
      entries = materialEntries(kind)
      break
    case 'entity':
      entries = entityEntries(false)
      break
    case 'projectile':
      entries = entityEntries(true)
      break
    case 'enchantment':
      entries = ENCHANTMENTS.map((e) => ({
        id: e.id,
        name: e.name,
        meta: `max ${e.maxLevel}`,
        tags: [e.category],
      }))
      break
    default:
      entries = []
  }
  ENTRY_CACHE.set(kind, entries)
  return entries
}

const FUSE_CACHE = new Map<string, Fuse<RegistryEntry>>()

function fuseFor(kind: VariableKind): Fuse<RegistryEntry> {
  const cached = FUSE_CACHE.get(kind)
  if (cached) return cached
  const fuse = new Fuse(entriesFor(kind), {
    keys: [
      { name: 'id', weight: 2 },
      { name: 'name', weight: 2 },
      { name: 'tags', weight: 0.5 },
    ],
    threshold: 0.35,
    ignoreLocation: true,
  })
  FUSE_CACHE.set(kind, fuse)
  return fuse
}

export function search(kind: VariableKind, query: string, limit = 60): RegistryEntry[] {
  const entries = entriesFor(kind)
  const trimmed = query.trim()
  if (!trimmed) return entries.slice(0, limit)

  // Exact and prefix hits first — typing "coral_fan" should not rank
  // "dead_coral_fan" above "brain_coral_fan" on fuzziness alone.
  const needle = trimmed.toLowerCase().replace(/\s+/g, '_')
  const exact: RegistryEntry[] = []
  const prefix: RegistryEntry[] = []
  const contains: RegistryEntry[] = []
  for (const entry of entries) {
    if (entry.id === needle) exact.push(entry)
    else if (entry.id.startsWith(needle)) prefix.push(entry)
    else if (entry.id.includes(needle) || entry.name.toLowerCase().includes(trimmed.toLowerCase())) {
      contains.push(entry)
    }
  }
  const ranked = [...exact, ...prefix, ...contains]
  if (ranked.length >= limit) return ranked.slice(0, limit)

  const seen = new Set(ranked.map((e) => e.id))
  for (const hit of fuseFor(kind).search(trimmed, { limit })) {
    if (!seen.has(hit.item.id)) ranked.push(hit.item)
  }
  return ranked.slice(0, limit)
}

export interface TagGroup {
  tag: string
  label: string
  ids: string[]
}

const TAG_LABELS: Record<string, string> = {
  dye: 'All dyes',
  wool: 'All wool',
  carpet: 'All carpets',
  bed: 'All beds',
  banner: 'All banners',
  candle: 'All candles',
  shulker_box: 'All shulker boxes',
  terracotta: 'All terracotta',
  glazed_terracotta: 'All glazed terracotta',
  concrete: 'All concrete',
  concrete_powder: 'All concrete powder',
  stained_glass: 'All stained glass',
  stained_glass_pane: 'All stained glass panes',
  coral: 'All coral',
  coral_block: 'All coral blocks',
  coral_fan: 'All coral fans',
  ore: 'All ores',
  raw_block: 'All raw ore blocks',
  ingot: 'All ingots',
  log: 'All logs',
  wood: 'All wood',
  planks: 'All planks',
  leaves: 'All leaves',
  sapling: 'All saplings',
  slab: 'All slabs',
  stairs: 'All stairs',
  wall: 'All walls',
  fence: 'All fences',
  fence_gate: 'All fence gates',
  door: 'All doors',
  trapdoor: 'All trapdoors',
  button: 'All buttons',
  pressure_plate: 'All pressure plates',
  sign: 'All signs',
  boat: 'All boats',
  bricks: 'All bricks',
  copper_block: 'All copper blocks',
  froglight: 'All froglights',
  amethyst: 'All amethyst',
  mushroom: 'All mushrooms',
  music_disc: 'All music discs',
  smithing_template: 'All smithing templates',
  potion: 'All potions',
  crop: 'All crops',
  spawn_egg: 'All spawn eggs',
}

/** Variants that are almost never what a quest wants. */
const EXCLUDED_PREFIXES = ['dead_', 'stripped_', 'infested_', 'waxed_', 'potted_']

/** One-click material groups for the bulk generator and the picker. */
export function tagGroups(kind: 'block' | 'item' | 'material'): TagGroup[] {
  const pool = materialEntries(kind)
  return Object.entries(TAG_LABELS)
    .map(([tag, label]) => ({
      tag,
      label,
      ids: pool
        .filter(
          (e) => e.tags.includes(tag) && !EXCLUDED_PREFIXES.some((p) => e.id.startsWith(p)),
        )
        .map((e) => e.id),
    }))
    .filter((group) => group.ids.length > 1)
}

/** Groups whose label or tag matches a search query, best match first. */
export function matchingGroups(kind: VariableKind, query: string): TagGroup[] {
  if (!['block', 'item', 'material'].includes(kind)) return []
  const needle = query.trim().toLowerCase().replace(/\s+/g, '_')
  if (!needle) return []
  return tagGroups(kind as 'block' | 'item' | 'material')
    .filter((g) => g.tag.includes(needle) || g.label.toLowerCase().includes(needle.replace(/_/g, ' ')))
    .sort((a, b) => a.tag.length - b.tag.length)
}
