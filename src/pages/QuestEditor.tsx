import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useGrind } from '../store/useGrind'
import { getAction, type VariableKind } from '../data/actions'
import { POTION_TYPES } from '../data/potions'
import { createQuest } from '../lib/factory'
import { applyTemplate, buildStepInfo } from '../lib/templates'
import { fileIdFor, placementIdFor, placements } from '../lib/files'
import { validateFile } from '../lib/validate'
import { ActionPicker } from '../components/ActionPicker'
import { RegistryPicker } from '../components/RegistryPicker'
import { LorePreview } from '../components/LorePreview'
import { Badge, Button, Card, Field, Select, TextInput } from '../components/ui'
import type { Quest, QuestStep, Tier } from '../types'

const REGISTRY_KINDS: VariableKind[] = ['block', 'item', 'material', 'entity', 'projectile', 'enchantment']

export function QuestEditor() {
  const { uid } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { settings, quests, updateQuest, addQuest, removeQuest, saveToLibrary, library } = useGrind()

  const existing = quests.find((q) => q.uid === uid) ?? library.find((q) => q.uid === uid)
  const [localDraft, setLocalDraft] = useState<Quest | null>(() =>
    existing
      ? null
      : createQuest(settings, {
          tier: (params.get('tier') as Tier) ?? 'daily',
          week: params.get('week') ? Number(params.get('week')) : undefined,
          existingKeys: quests.map((q) => q.key),
        }),
  )

  const quest = existing ?? localDraft
  const isNew = !existing

  const patch = (changes: Partial<Quest>) => {
    if (existing) updateQuest(existing.uid, changes)
    else setLocalDraft((draft) => (draft ? applyTemplate({ ...draft, ...changes }, settings) : draft))
  }

  const issues = useMemo(
    () => (quest ? validateFile([quest], settings) : []),
    [quest, settings],
  )

  if (!quest) return <p className="text-sm text-ink-400">Quest not found.</p>

  const action = getAction(quest.type)
  const kind = action?.kind ?? 'text'
  const targets = placements(settings)
  const inLibrary = !!library.find((q) => q.uid === quest.uid)

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <Link to={inLibrary ? '/library' : '/'} className="text-sm text-ink-400 hover:text-ink-50">
            ← Back
          </Link>
          <h1 className="text-xl font-semibold">{isNew ? 'New quest' : quest.name}</h1>
          {issues.map((issue, i) => (
            <Badge key={i} tone={issue.level === 'error' ? 'bad' : 'warn'}>
              {issue.message.replace(`${quest.key}: `, '')}
            </Badge>
          ))}
        </div>

        <Card className="space-y-4 p-4">
          <div className="grid gap-3 sm:grid-cols-[8rem_1fr]">
            <Field label="Quest id">
              <TextInput value={quest.key} onChange={(e) => patch({ key: e.target.value })} />
            </Field>
            <Field label="Title" hint="The tier prefix is added automatically.">
              <TextInput value={quest.title} onChange={(e) => patch({ title: e.target.value })} />
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="File">
              <Select
                value={placementIdFor(quest)}
                onChange={(e) => {
                  const target = targets.find((t) => t.id === e.target.value)
                  if (target) patch({ tier: target.tier, week: target.week })
                }}
              >
                {targets.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Section" hint="Groups quests under a comment divider.">
              <TextInput
                value={quest.section ?? ''}
                placeholder="none"
                onChange={(e) => patch({ section: e.target.value || undefined })}
              />
            </Field>
            <Field label="Availability">
              <Select
                value={quest.exclusive ?? ''}
                onChange={(e) =>
                  patch({ exclusive: (e.target.value || undefined) as Quest['exclusive'] })
                }
              >
                <option value="">not set</option>
                <option value="free">free</option>
                <option value="premium">premium</option>
              </Select>
            </Field>
          </div>
        </Card>

        {!quest.steps?.length && (
          <Card className="space-y-4 p-4">
            <Field label="Action" hint={action?.hint}>
              <ActionPicker value={quest.type} onChange={(type) => patch({ type })} />
            </Field>

            <VariableInput
              kind={kind}
              quest={quest}
              onVariables={(variables) => patch({ variables })}
              onRoot={(variableRoot) => patch({ variableRoot })}
            />

            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Required progress">
                <TextInput
                  type="number"
                  value={quest.requiredProgress ?? ''}
                  onChange={(e) => patch({ requiredProgress: Number(e.target.value) || undefined })}
                />
              </Field>
              <Field label="Points">
                <TextInput
                  type="number"
                  value={quest.points ?? ''}
                  onChange={(e) => patch({ points: Number(e.target.value) || undefined })}
                />
              </Field>
              <Field label="Lore noun" hint="Overrides the auto-pluralised name.">
                <TextInput
                  value={quest.noun ?? ''}
                  placeholder="auto"
                  onChange={(e) => patch({ noun: e.target.value || undefined })}
                />
              </Field>
            </div>
          </Card>
        )}

        <StepsEditor quest={quest} patch={patch} />

        <Card className="space-y-4 p-4">
          <h2 className="text-sm font-semibold">Restrictions</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Whitelisted worlds">
              <WorldChips
                available={settings.worlds.map((w) => w.id)}
                value={quest.whitelistedWorlds ?? []}
                onChange={(whitelistedWorlds) =>
                  patch({ whitelistedWorlds: whitelistedWorlds.length ? whitelistedWorlds : undefined })
                }
              />
            </Field>
            <Field label="Blacklisted worlds">
              <WorldChips
                available={settings.worlds.map((w) => w.id)}
                value={quest.blacklistedWorlds ?? []}
                onChange={(blacklistedWorlds) =>
                  patch({ blacklistedWorlds: blacklistedWorlds.length ? blacklistedWorlds : undefined })
                }
              />
            </Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Whitelisted regions" hint="Comma separated WorldGuard regions.">
              <TextInput
                value={(quest.whitelistedRegions ?? []).join(', ')}
                onChange={(e) => patch({ whitelistedRegions: splitList(e.target.value) })}
              />
            </Field>
            <Field label="Blacklisted regions">
              <TextInput
                value={(quest.blacklistedRegions ?? []).join(', ')}
                onChange={(e) => patch({ blacklistedRegions: splitList(e.target.value) })}
              />
            </Field>
          </div>
          <Field label="Complete commands" hint="One per line. Runs when the quest completes.">
            <textarea
              rows={2}
              value={(quest.completeCommands ?? []).join('\n')}
              onChange={(e) =>
                patch({
                  completeCommands: e.target.value.split('\n').filter((l) => l.trim()) || undefined,
                })
              }
              className="w-full rounded-lg border border-ink-600 bg-ink-850 px-3 py-1.5 font-mono text-xs outline-none focus:border-grass-400"
            />
          </Field>
        </Card>

        <Card className="space-y-4 p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Icon &amp; lore</h2>
            <label className="flex items-center gap-2 text-xs text-ink-400">
              <input
                type="checkbox"
                checked={quest.templated}
                onChange={(e) => {
                  const templated = e.target.checked
                  if (existing) updateQuest(existing.uid, { templated })
                  else
                    setLocalDraft((d) =>
                      d ? applyTemplate({ ...d, templated }, settings) : d,
                    )
                }}
              />
              Auto-generate from the {quest.tier} template
            </label>
          </div>

          <Field label="Icon material">
            <RegistryPicker
              kind="item"
              multiple={false}
              value={quest.item.material ? [quest.item.material] : []}
              onChange={(next) => patch({ item: { ...quest.item, material: next[0] ?? '' } })}
            />
          </Field>

          <Field label="Display name">
            <TextInput
              value={quest.item.name}
              disabled={quest.templated}
              onChange={(e) => patch({ item: { ...quest.item, name: e.target.value } })}
            />
          </Field>

          <Field
            label="Lore"
            hint={
              quest.templated
                ? 'Generated from the template. Untick auto-generate to edit by hand.'
                : 'One line per row. Colour codes: &a, &l, {#27F5B0}.'
            }
          >
            <textarea
              rows={12}
              value={quest.item.lore.join('\n')}
              disabled={quest.templated}
              onChange={(e) =>
                patch({ item: { ...quest.item, lore: e.target.value.split('\n') } })
              }
              className="w-full rounded-lg border border-ink-600 bg-ink-850 px-3 py-2 font-mono text-xs outline-none focus:border-grass-400 disabled:opacity-60"
            />
          </Field>
        </Card>

        <div className="flex flex-wrap gap-2">
          {isNew ? (
            <Button
              variant="primary"
              onClick={() => {
                addQuest(quest)
                navigate(`/file/${fileIdFor(quest.tier, quest.week)}`)
              }}
            >
              Add to grind
            </Button>
          ) : (
            <>
              <Button onClick={() => saveToLibrary(quest.uid)}>Save to library</Button>
              <Button
                variant="danger"
                onClick={() => {
                  removeQuest(quest.uid)
                  navigate('/')
                }}
              >
                Delete
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="lg:sticky lg:top-20 lg:self-start">
        <p className="mb-2 text-xs tracking-wide text-ink-400 uppercase">In-game preview</p>
        <LorePreview quest={quest} />
        <p className="mt-3 text-xs text-ink-600">
          Colour codes render exactly as the server shows them, including {'{#RRGGBB}'} hex.
        </p>
      </div>
    </div>
  )
}

function splitList(value: string): string[] | undefined {
  const items = value
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean)
  return items.length ? items : undefined
}

function VariableInput({
  kind,
  quest,
  onVariables,
  onRoot,
}: {
  kind: VariableKind
  quest: Quest
  onVariables: (next: string[]) => void
  onRoot: (next: Record<string, string> | undefined) => void
}) {
  if (kind === 'none') {
    return (
      <p className="rounded-lg border border-ink-700 bg-ink-850 px-3 py-2 text-xs text-ink-400">
        This action takes no <span className="font-mono">variable</span>. Progress counts every
        occurrence.
      </p>
    )
  }

  if (kind === 'root') {
    const root = quest.variableRoot ?? {}
    const setKey = (key: string, value: string | undefined) => {
      const next = { ...root }
      if (value === undefined) delete next[key]
      else next[key] = value
      onRoot(Object.keys(next).length ? next : undefined)
    }

    return (
      <Field
        label="Variable (sub-map)"
        hint="Written as a nested map, e.g. root: carrots{age:7}"
      >
        <div className="space-y-2">
          {quest.type === 'brew' && (
            <div className="flex gap-2">
              <span className="w-32 shrink-0 self-center text-xs text-ink-400">Potion type</span>
              <Select
                value={root.root ?? ''}
                onChange={(e) => setKey('root', e.target.value || undefined)}
              >
                <option value="">any potion</option>
                {POTION_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </Select>
            </div>
          )}
          {Object.entries(root)
            .filter(([key]) => !(quest.type === 'brew' && key === 'root'))
            .map(([key, value]) => (
              <div key={key} className="flex gap-2">
                <TextInput
                  value={key}
                  className="w-32"
                  onChange={(e) => {
                    const next = { ...root }
                    delete next[key]
                    next[e.target.value] = value
                    onRoot(next)
                  }}
                />
                <TextInput
                  value={value}
                  onChange={(e) => onRoot({ ...root, [key]: e.target.value })}
                />
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    const next = { ...root }
                    delete next[key]
                    onRoot(Object.keys(next).length ? next : undefined)
                  }}
                >
                  ✕
                </Button>
              </div>
            ))}
          <Button size="sm" onClick={() => setKey(quest.type === 'brew' ? '' : 'root', '')}>
            + key
          </Button>
        </div>
      </Field>
    )
  }

  if (!REGISTRY_KINDS.includes(kind)) {
    return (
      <Field label="Variable" hint="Free text — crate name, job, skill, message…">
        <TextInput
          value={quest.variables[0] ?? ''}
          onChange={(e) => onVariables(e.target.value ? [e.target.value] : [])}
        />
      </Field>
    )
  }

  return (
    <Field
      label="Variable"
      hint="Pick several to build an OR list — they're joined with ' OR ' on export."
    >
      <RegistryPicker kind={kind} value={quest.variables} onChange={onVariables} />
    </Field>
  )
}

function WorldChips({
  available,
  value,
  onChange,
}: {
  available: string[]
  value: string[]
  onChange: (next: string[]) => void
}) {
  return (
    <div className="flex flex-wrap gap-1">
      {available.map((world) => {
        const on = value.includes(world)
        return (
          <button
            key={world}
            type="button"
            onClick={() => onChange(on ? value.filter((w) => w !== world) : [...value, world])}
            className={
              on
                ? 'rounded border border-grass-500/50 bg-grass-500/20 px-2 py-1 font-mono text-xs text-grass-400'
                : 'rounded border border-ink-600 bg-ink-850 px-2 py-1 font-mono text-xs text-ink-400 hover:text-ink-50'
            }
          >
            {world}
          </button>
        )
      })}
      {value
        .filter((w) => !available.includes(w))
        .map((world) => (
          <button
            key={world}
            type="button"
            onClick={() => onChange(value.filter((w) => w !== world))}
            className="rounded border border-gold-400/50 bg-gold-400/10 px-2 py-1 font-mono text-xs text-gold-400"
            title="Not in your world list"
          >
            {world} ×
          </button>
        ))}
    </div>
  )
}

function StepsEditor({
  quest,
  patch,
}: {
  quest: Quest
  patch: (changes: Partial<Quest>) => void
}) {
  const { settings } = useGrind()
  const steps = quest.steps ?? []
  const template = settings.templates[quest.tier]

  const setStep = (index: number, changes: Partial<QuestStep>) => {
    const next = steps.map((s, i) => (i === index ? { ...s, ...changes } : s))
    // Keep the step's info line in sync unless it was hand-written.
    const step = next[index]
    if (!changes.info) step.info = [buildStepInfo(step, template)]
    patch({ steps: next })
  }

  return (
    <Card className="space-y-3 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">
          Steps {steps.length > 0 && <span className="text-ink-400">({steps.length})</span>}
        </h2>
        <Button
          size="sm"
          onClick={() => {
            const step: QuestStep = {
              type: quest.type || 'block-break',
              variables: [],
              requiredProgress: template.defaultRequiredProgress,
              points: Math.round(template.defaultPoints / (steps.length + 1)),
              info: [],
            }
            step.info = [buildStepInfo(step, template)]
            patch({ steps: [...steps, step] })
          }}
        >
          + Step
        </Button>
      </div>

      {steps.length === 0 ? (
        <p className="text-xs text-ink-400">
          A single-action quest. Add steps to turn it into a multi-stage quest — the plugin then
          tracks <span className="font-mono">%step%</span> of <span className="font-mono">%steps%</span>.
        </p>
      ) : (
        steps.map((step, i) => (
          <div key={i} className="space-y-2 rounded-lg border border-ink-700 p-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-ink-400">Step {i + 1}</span>
              <div className="flex-1" />
              <Button
                size="sm"
                variant="ghost"
                onClick={() => patch({ steps: steps.filter((_, j) => j !== i) })}
              >
                ✕
              </Button>
            </div>
            <ActionPicker value={step.type} onChange={(type) => setStep(i, { type })} />
            <RegistryPicker
              kind={getAction(step.type)?.kind ?? 'material'}
              value={step.variables}
              onChange={(variables) => setStep(i, { variables })}
            />
            <div className="grid grid-cols-2 gap-2">
              <Field label="Required progress">
                <TextInput
                  type="number"
                  value={step.requiredProgress ?? ''}
                  onChange={(e) => setStep(i, { requiredProgress: Number(e.target.value) || undefined })}
                />
              </Field>
              <Field label="Points">
                <TextInput
                  type="number"
                  value={step.points ?? ''}
                  onChange={(e) => setStep(i, { points: Number(e.target.value) || undefined })}
                />
              </Field>
            </div>
            <Field label="Info line">
              <TextInput
                value={step.info[0] ?? ''}
                onChange={(e) => setStep(i, { info: [e.target.value] })}
              />
            </Field>
          </div>
        ))
      )}
    </Card>
  )
}
