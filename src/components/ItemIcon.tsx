import { useEffect, useState } from 'react'

/**
 * Vanilla textures from a public CDN. Assets are optional decoration — if the
 * CDN is unreachable (offline, blocked) every icon falls back to a letter tile
 * and the app keeps working.
 */
const CDN = 'https://cdn.jsdelivr.net/gh/InventivetalentDev/minecraft-assets@1.21.4/assets/minecraft/textures'

/** Textures that vanilla tints at runtime, so there's no per-id PNG to fetch. */
function textureName(id: string): string {
  if (id.endsWith('_spawn_egg')) return 'spawn_egg'
  return id
}

export function ItemIcon({ id, size = 24 }: { id: string; size?: number }) {
  const [stage, setStage] = useState<'item' | 'block' | 'fallback'>('item')

  useEffect(() => setStage('item'), [id])

  const style = { width: size, height: size, imageRendering: 'pixelated' as const }

  if (!id || stage === 'fallback') {
    return (
      <span
        style={{ width: size, height: size, fontSize: size * 0.5 }}
        className="inline-flex shrink-0 items-center justify-center rounded border border-ink-600 bg-ink-800 font-semibold text-ink-400"
      >
        {(id || '?')[0].toUpperCase()}
      </span>
    )
  }

  return (
    <img
      src={`${CDN}/${stage}/${textureName(id.toLowerCase())}.png`}
      alt=""
      style={style}
      className="shrink-0"
      onError={() => setStage(stage === 'item' ? 'block' : 'fallback')}
    />
  )
}
