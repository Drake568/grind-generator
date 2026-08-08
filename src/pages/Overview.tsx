import { Link } from 'react-router-dom'
import { useGrind } from '../store/useGrind'
import { MARATHON_HOST_WEEK, questFiles, questsInFile, totalPoints, typeBreakdown } from '../lib/files'
import { countBySeverity, validateFile } from '../lib/validate'
import { Badge, Button, Card, Field, TextInput } from '../components/ui'
import { ItemIcon } from '../components/ItemIcon'

export function Overview() {
  const { settings, quests, setSettings } = useGrind()
  const files = questFiles(settings)

  const grandTotal = totalPoints(quests)
  const allIssues = files.flatMap((file) =>
    validateFile(questsInFile(quests, file), settings),
  )
  const { errors, warnings } = countBySeverity(allIssues)

  return (
    <div className="space-y-6">
      <Card className="p-4">
        <div className="flex flex-wrap items-end gap-4">
          <Field label="Grind name" className="w-64">
            <TextInput
              value={settings.grindName}
              onChange={(e) => setSettings({ grindName: e.target.value })}
            />
          </Field>
          <Field label="Weeks" className="w-24">
            <TextInput
              type="number"
              min={1}
              max={12}
              value={settings.weekCount}
              onChange={(e) => setSettings({ weekCount: Number(e.target.value) || 1 })}
            />
          </Field>
          <div className="flex-1" />
          <div className="flex items-center gap-2 text-sm">
            <Badge tone="neutral">{quests.filter((q) => q.enabled).length} active quests</Badge>
            <Badge tone="good">{grandTotal.toLocaleString()} points</Badge>
            {errors > 0 && <Badge tone="bad">{errors} errors</Badge>}
            {warnings > 0 && <Badge tone="warn">{warnings} warnings</Badge>}
            {errors === 0 && warnings === 0 && quests.length > 0 && (
              <Badge tone="good">all checks pass</Badge>
            )}
          </div>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {files.map((file) => {
          const inFile = questsInFile(quests, file)
          const issues = validateFile(inFile, settings)
          const counts = countBySeverity(issues)
          const breakdown = typeBreakdown(inFile)
          const disabled = inFile.filter((q) => !q.enabled).length
          const marathon = inFile.filter((q) => q.tier === 'marathon').length

          return (
            <Card key={file.id} className="flex flex-col p-4">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-base font-semibold">{file.label}</h2>
                  <p className="font-mono text-xs text-ink-400">{file.fileName}</p>
                  {marathon > 0 && (
                    <p className="mt-1 text-xs text-gold-400">
                      includes {marathon} marathon quest{marathon === 1 ? '' : 's'}
                    </p>
                  )}
                </div>
                <div className="flex flex-col items-end gap-1">
                  {counts.errors > 0 && <Badge tone="bad">{counts.errors} errors</Badge>}
                  {counts.warnings > 0 && <Badge tone="warn">{counts.warnings} warnings</Badge>}
                </div>
              </div>

              <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
                <Stat label="quests" value={inFile.filter((q) => q.enabled).length} />
                <Stat label="points" value={totalPoints(inFile).toLocaleString()} />
                <Stat label="disabled" value={disabled} />
              </dl>

              <div className="mt-3 flex flex-wrap gap-1">
                {breakdown.slice(0, 6).map((entry) => (
                  <span
                    key={entry.type}
                    className="rounded border border-ink-700 px-1.5 py-0.5 font-mono text-[10px] text-ink-400"
                  >
                    {entry.type} ×{entry.count}
                  </span>
                ))}
                {breakdown.length > 6 && (
                  <span className="px-1 text-[10px] text-ink-600">
                    +{breakdown.length - 6} more
                  </span>
                )}
              </div>

              <div className="mt-3 flex -space-x-1">
                {inFile.slice(0, 12).map((quest) => (
                  <ItemIcon key={quest.uid} id={quest.item.material} size={18} />
                ))}
              </div>

              <div className="mt-4 flex gap-2">
                <Link to={`/file/${file.id}`}>
                  <Button size="sm">Open</Button>
                </Link>
                <Link to={`/quest/new?tier=${file.tier}${file.week ? `&week=${file.week}` : ''}`}>
                  <Button size="sm" variant="primary">
                    + Quest
                  </Button>
                </Link>
                {file.week === MARATHON_HOST_WEEK && (
                  <Link to="/quest/new?tier=marathon">
                    <Button size="sm">+ Marathon</Button>
                  </Link>
                )}
              </div>
            </Card>
          )
        })}
      </div>

      {allIssues.length > 0 && (
        <Card className="p-4">
          <h2 className="mb-2 text-sm font-semibold">Checks</h2>
          <ul className="space-y-1 text-sm">
            {allIssues.slice(0, 40).map((issue, i) => (
              <li key={i} className="flex items-start gap-2">
                <Badge tone={issue.level === 'error' ? 'bad' : 'warn'}>
                  {issue.level === 'error' ? 'error' : 'warn'}
                </Badge>
                <span className="text-ink-200">{issue.message}</span>
              </li>
            ))}
            {allIssues.length > 40 && (
              <li className="text-xs text-ink-400">+{allIssues.length - 40} more</li>
            )}
          </ul>
        </Card>
      )}

      {quests.length === 0 && (
        <Card className="p-8 text-center">
          <p className="text-sm text-ink-200">This grind is empty.</p>
          <p className="mt-1 text-sm text-ink-400">
            Import last season's files on the{' '}
            <Link to="/export" className="text-grass-400 underline">
              Export/Import
            </Link>{' '}
            page, generate a batch on{' '}
            <Link to="/bulk" className="text-grass-400 underline">
              Bulk generate
            </Link>
            , or add one quest at a time.
          </p>
        </Card>
      )}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg bg-ink-850 py-2">
      <dd className="text-lg leading-none font-semibold">{value}</dd>
      <dt className="mt-1 text-[10px] tracking-wide text-ink-400 uppercase">{label}</dt>
    </div>
  )
}
