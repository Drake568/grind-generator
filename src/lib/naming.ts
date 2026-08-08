const TIER_PREFIX = /^\s*(?:daily|week\s*\d+|weekly|marathon|season)\s*[-–—:]\s*/i

/** "Daily - Copper Smelter" -> "Copper Smelter". */
export function extractTitle(name: string): string {
  return name.replace(TIER_PREFIX, '').trim() || name.trim()
}

/** Next unused key for a tier, following that tier's numbering scheme. */
export function nextKey(existing: Iterable<string>, tier: string, week?: number): string {
  const taken = new Set(existing)
  const make = (n: number) => {
    if (tier === 'weekly') return `${week ?? 1}_${n}`
    if (tier === 'marathon') return `mar_${n}`
    return String(n)
  }
  let n = 1
  while (taken.has(make(n))) n += 1
  return make(n)
}
