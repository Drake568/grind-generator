import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useGrind } from '../store/useGrind'
import { getAction } from '../data/actions'
import { fileIdFor, placements } from '../lib/files'
import { createQuest } from '../lib/factory'
import { displayName, tagGroups } from '../lib/registry'
import { ActionPicker } from '../components/ActionPicker'
import { RegistryPicker } from '../components/RegistryPicker'
import { LorePreview } from '../components/LorePreview'
import { Button, Card, EmptyState, Field, Select, TextInput } from '../components/ui'
import { ItemIcon } from '../components/ItemIcon'
import type { Quest } from '../types'

/**
 * Generates one quest per selected material from a single template — the
 * "5 corals, 6 dye groups, 16 wools" pattern, in one pass instead of 16 copies.
 */
export function BulkGenerator() {
  const navigate = useNavigate()
  const { settings, quests, addQuest } = useGrind()
  const targets = placements(settings)

  const [targetId, setTargetId] = useState('daily')
  const [type, setType] = useState('block-break')
  const [materials, setMaterials] = useState<string[]>([])
  const [titlePattern, setTitlePattern] = useState('{Material} Breaker')
  const [requiredProgress, setRequiredProgress] = useState<number>(128)
  const [points, setPoints] = useState<number>(10)
  const [section, setSection] = useState('')
  const [worlds, setWorlds] = useState<string[]>([])
  const [groupQuery, setGroupQuery] = useState('')

  const target = targets.find((t) => t.id === targetId)!
  const action = getAction(type)
  const kind = action?.kind === 'entity' || action?.kind === 'projectile' ? action.kind : 'material'

  const groups = useMemo(() => {
    const all = tagGroups(action?.kind === 'block' ? 'block' : action?.kind === 'item' ? 'item' : 'material')
    const needle = groupQuery.trim().toLowerCase()
    return needle ? all.filter((g) => g.label.toLowerCase().includes(needle) || g.tag.includes(needle)) : all
  }, [action?.kind, groupQuery])

  const preview: Quest[] = useMemo(() => {
    const keys = quests.map((q) => q.key)
    return materials.map((material, i) => {
      const quest = createQuest(settings, {
        tier: target.tier,
        week: target.week,
        existingKeys: [...keys, ...materials.slice(0, i).map((_, j) => `pending-${j}`)],
        type,
        variables: [material],
        material,
        title: titlePattern.replace(/\{Material\}/g, displayName(material)),
        requiredProgress,
        points,
        section: section || undefined,
        whitelistedWorlds: worlds.length ? worlds : undefined,
      })
      // createQuest can't see the keys of its own siblings, so number them here.
      return { ...quest, key: nthKey(keys, target.tier, target.week, i) }
    })
  }, [materials, settings, target, type, titlePattern, requiredProgress, points, section, worlds, quests])

  const addAll = () => {
    preview.forEach((quest) => addQuest(quest))
    navigate(`/file/${fileIdFor(target.tier, target.week)}`)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold">Bulk generate</h1>
        <span className="text-sm text-ink-400">
          One quest per material, all from the same template.
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-4">
          <Card className="space-y-4 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Target file">
                <Select value={targetId} onChange={(e) => setTargetId(e.target.value)}>
                  {targets.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Section divider" hint="Optional comment header above the batch.">
                <TextInput
                  value={section}
                  placeholder="e.g. Coral Block Sell"
                  onChange={(e) => setSection(e.target.value)}
                />
              </Field>
            </div>

            <Field label="Action" hint={action?.hint}>
              <ActionPicker value={type} onChange={setType} />
            </Field>

            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Required progress">
                <TextInput
                  type="number"
                  value={requiredProgress}
                  onChange={(e) => setRequiredProgress(Number(e.target.value) || 0)}
                />
              </Field>
              <Field label="Points each">
                <TextInput
                  type="number"
                  value={points}
                  onChange={(e) => setPoints(Number(e.target.value) || 0)}
                />
              </Field>
              <Field label="Title pattern" hint="{Material} is replaced per quest.">
                <TextInput value={titlePattern} onChange={(e) => setTitlePattern(e.target.value)} />
              </Field>
            </div>

            <Field label="Whitelisted worlds">
              <div className="flex flex-wrap gap-1">
                {settings.worlds.map((world) => {
                  const on = worlds.includes(world.id)
                  return (
                    <button
                      key={world.id}
                      type="button"
                      onClick={() =>
                        setWorlds(on ? worlds.filter((w) => w !== world.id) : [...worlds, world.id])
                      }
                      className={
                        on
                          ? 'rounded border border-grass-500/50 bg-grass-500/20 px-2 py-1 font-mono text-xs text-grass-400'
                          : 'rounded border border-ink-600 bg-ink-850 px-2 py-1 font-mono text-xs text-ink-400'
                      }
                    >
                      {world.id}
                    </button>
                  )
                })}
              </div>
            </Field>
          </Card>

          <Card className="space-y-3 p-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold">Materials ({materials.length})</h2>
              <Button size="sm" variant="ghost" onClick={() => setMaterials([])} disabled={!materials.length}>
                Clear
              </Button>
            </div>
            <RegistryPicker kind={kind} value={materials} onChange={setMaterials} />

            <div>
              <div className="mb-2 flex items-center gap-2">
                <span className="text-xs tracking-wide text-ink-400 uppercase">Quick groups</span>
                <TextInput
                  value={groupQuery}
                  onChange={(e) => setGroupQuery(e.target.value)}
                  placeholder="filter groups…"
                  className="w-40 !py-1 text-xs"
                />
              </div>
              <div className="flex flex-wrap gap-1">
                {groups.map((group) => (
                  <button
                    key={group.tag}
                    type="button"
                    onClick={() =>
                      setMaterials((current) => [
                        ...current,
                        ...group.ids.filter((id) => !current.includes(id)),
                      ])
                    }
                    className="rounded border border-ink-600 bg-ink-850 px-2 py-1 text-xs text-ink-200 hover:border-grass-500/50 hover:text-grass-400"
                  >
                    {group.label}
                    <span className="ml-1 text-ink-600">{group.ids.length}</span>
                  </button>
                ))}
              </div>
            </div>
          </Card>

          <div className="flex items-center gap-3">
            <Button variant="primary" onClick={addAll} disabled={!materials.length}>
              Add {preview.length} quest{preview.length === 1 ? '' : 's'} to {target.label}
            </Button>
            <span className="text-sm text-ink-400">
              {(preview.length * points).toLocaleString()} points total
            </span>
          </div>
        </div>

        <div className="space-y-3 lg:sticky lg:top-20 lg:self-start">
          <p className="text-xs tracking-wide text-ink-400 uppercase">Preview</p>
          {preview.length === 0 ? (
            <EmptyState title="Pick some materials">
              Use a quick group like <em>All coral blocks</em>, or search above.
            </EmptyState>
          ) : (
            <>
              <LorePreview quest={preview[0]} />
              <Card className="max-h-72 overflow-y-auto p-2">
                {preview.map((quest) => (
                  <div key={quest.key} className="flex items-center gap-2 px-1 py-0.5 text-xs">
                    <span className="w-10 shrink-0 text-right font-mono text-ink-600">{quest.key}</span>
                    <ItemIcon id={quest.item.material} size={16} />
                    <span className="truncate">{quest.name}</span>
                  </div>
                ))}
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

/** Sequential key for the nth quest of a batch. */
function nthKey(existing: string[], tier: string, week: number | undefined, index: number): string {
  const taken = new Set(existing)
  const make = (n: number) =>
    tier === 'weekly' ? `${week ?? 1}_${n}` : tier === 'marathon' ? `mar_${n}` : String(n)
  let found = 0
  for (let n = 1; n < 10000; n += 1) {
    if (taken.has(make(n))) continue
    if (found === index) return make(n)
    found += 1
  }
  return make(index + 1)
}
