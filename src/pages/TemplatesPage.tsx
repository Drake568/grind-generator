import { useGrind } from '../store/useGrind'
import { DEFAULT_SETTINGS } from '../lib/templates'
import { createQuest } from '../lib/factory'
import { LorePreview } from '../components/LorePreview'
import { Button, Card, Field, TextInput } from '../components/ui'
import type { Tier, TierTemplate } from '../types'

const TIERS: Array<{ tier: Tier; label: string; sample: { type: string; variables: string[] } }> = [
  { tier: 'daily', label: 'Daily', sample: { type: 'block-break', variables: ['calcite'] } },
  { tier: 'weekly', label: 'Weekly', sample: { type: 'kill-mob', variables: ['hoglin', 'zoglin'] } },
  { tier: 'marathon', label: 'Marathon', sample: { type: 'craft', variables: ['firework_rocket'] } },
]

export function TemplatesPage() {
  const { settings, setSettings, regenerateAll } = useGrind()

  const setTemplate = (tier: Tier, patch: Partial<TierTemplate>) =>
    setSettings({
      templates: { ...settings.templates, [tier]: { ...settings.templates[tier], ...patch } },
    })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold">Templates</h1>
        <span className="text-sm text-ink-400">
          Every templated quest regenerates its name and lore from these.
        </span>
        <div className="flex-1" />
        <Button onClick={regenerateAll}>Regenerate all quests</Button>
        <Button
          variant="ghost"
          onClick={() => setSettings({ templates: DEFAULT_SETTINGS.templates })}
        >
          Reset to defaults
        </Button>
      </div>

      {TIERS.map(({ tier, label, sample }) => {
        const template = settings.templates[tier]
        const preview = createQuest(settings, {
          tier,
          week: 2,
          existingKeys: [],
          type: sample.type,
          variables: sample.variables,
          material: sample.variables[0],
          title: 'Example Quest',
          whitelistedWorlds: tier === 'daily' ? ['resource_world', 'spawn'] : undefined,
        })

        return (
          <Card key={tier} className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="space-y-3">
              <h2 className="text-base font-semibold">{label}</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Quest name pattern" hint="{title} and {week} are substituted.">
                  <TextInput
                    value={template.namePattern}
                    onChange={(e) => setTemplate(tier, { namePattern: e.target.value })}
                  />
                </Field>
                <Field label="Icon name pattern">
                  <TextInput
                    value={template.itemNamePattern}
                    onChange={(e) => setTemplate(tier, { itemNamePattern: e.target.value })}
                  />
                </Field>
              </div>
              <div className="grid gap-3 sm:grid-cols-4">
                <Field label="Highlight" hint="numbers &amp; items">
                  <TextInput
                    value={template.highlight}
                    onChange={(e) => setTemplate(tier, { highlight: e.target.value })}
                  />
                </Field>
                <Field label="Accent" hint="INFORMATION header">
                  <TextInput
                    value={template.accent}
                    onChange={(e) => setTemplate(tier, { accent: e.target.value })}
                  />
                </Field>
                <Field label="Default points">
                  <TextInput
                    type="number"
                    value={template.defaultPoints}
                    onChange={(e) => setTemplate(tier, { defaultPoints: Number(e.target.value) || 0 })}
                  />
                </Field>
                <Field label="Default progress">
                  <TextInput
                    type="number"
                    value={template.defaultRequiredProgress}
                    onChange={(e) =>
                      setTemplate(tier, { defaultRequiredProgress: Number(e.target.value) || 0 })
                    }
                  />
                </Field>
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs tracking-wide text-ink-400 uppercase">Preview</p>
              <LorePreview quest={preview} />
            </div>
          </Card>
        )
      })}

      <Card className="space-y-4 p-4">
        <h2 className="text-base font-semibold">Worlds</h2>
        <p className="text-sm text-ink-400">
          The label is what appears in the "this quest only works on…" lore warning.
        </p>
        <div className="space-y-2">
          {settings.worlds.map((world, i) => (
            <div key={i} className="flex gap-2">
              <TextInput
                value={world.id}
                placeholder="world id"
                className="w-56 font-mono"
                onChange={(e) =>
                  setSettings({
                    worlds: settings.worlds.map((w, j) =>
                      j === i ? { ...w, id: e.target.value } : w,
                    ),
                  })
                }
              />
              <TextInput
                value={world.label}
                placeholder="lore label"
                onChange={(e) =>
                  setSettings({
                    worlds: settings.worlds.map((w, j) =>
                      j === i ? { ...w, label: e.target.value } : w,
                    ),
                  })
                }
              />
              <Button
                variant="ghost"
                onClick={() => setSettings({ worlds: settings.worlds.filter((_, j) => j !== i) })}
              >
                ✕
              </Button>
            </div>
          ))}
          <Button
            size="sm"
            onClick={() => setSettings({ worlds: [...settings.worlds, { id: '', label: '' }] })}
          >
            + World
          </Button>
        </div>

        <Field label="Shop sell hint" hint="Appended to /shop sell quests.">
          <TextInput
            value={settings.sellHint}
            onChange={(e) => setSettings({ sellHint: e.target.value })}
          />
        </Field>
        <Field label="actions-version" hint="Written as the last line of every file.">
          <TextInput
            type="number"
            className="w-32"
            value={settings.actionsVersion}
            onChange={(e) => setSettings({ actionsVersion: Number(e.target.value) || 2 })}
          />
        </Field>
      </Card>
    </div>
  )
}
