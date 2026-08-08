import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMemo, useState } from 'react'
import { useGrind } from '../store/useGrind'
import { MARATHON_HOST_WEEK, placements, questFiles, questsInFile, totalPoints } from '../lib/files'
import { validateFile } from '../lib/validate'
import { Badge, Button, Card, EmptyState, Select, TextInput } from '../components/ui'
import { ItemIcon } from '../components/ItemIcon'
import { stripColors } from '../lib/colors'
import type { Quest, Tier } from '../types'

export function FileView() {
  const { fileId } = useParams()
  const navigate = useNavigate()
  const { settings, quests, updateQuest, removeQuest, duplicateQuest, reorderQuest, renumberFile, moveQuest } =
    useGrind()
  const [filter, setFilter] = useState('')

  const files = questFiles(settings)
  const targets = placements(settings)
  const file = files.find((f) => f.id === fileId)

  const inFile = useMemo(() => (file ? questsInFile(quests, file) : []), [quests, file])
  const issuesByQuest = useMemo(() => {
    if (!file) return new Map<string, number>()
    const map = new Map<string, number>()
    for (const issue of validateFile(inFile, settings)) {
      if (issue.questUid) map.set(issue.questUid, (map.get(issue.questUid) ?? 0) + 1)
    }
    return map
  }, [inFile, settings, file])

  if (!file) {
    return <EmptyState title="No such file">That file is not part of this grind.</EmptyState>
  }

  const hostsMarathon = file.tier === 'weekly' && file.week === MARATHON_HOST_WEEK
  const needle = filter.trim().toLowerCase()
  const shown = needle
    ? inFile.filter(
        (q) =>
          q.name.toLowerCase().includes(needle) ||
          q.type.includes(needle) ||
          q.key.includes(needle) ||
          q.variables.some((v) => v.includes(needle)),
      )
    : inFile

  let lastSection: string | undefined

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Link to="/" className="text-sm text-ink-400 hover:text-ink-50">
          ← Overview
        </Link>
        <h1 className="text-xl font-semibold">{file.label}</h1>
        <span className="font-mono text-xs text-ink-400">{file.fileName}</span>
        <Badge tone="good">{totalPoints(inFile).toLocaleString()} pts</Badge>
        <div className="flex-1" />
        <TextInput
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter quests…"
          className="w-56"
        />
        <Button
          size="sm"
          onClick={() => {
            renumberFile(file.tier, file.week)
            // Marathon quests share this file but keep their own `mar_N` run.
            if (hostsMarathon) renumberFile('marathon')
          }}
        >
          Renumber ids
        </Button>
        {hostsMarathon && (
          <Link to="/quest/new?tier=marathon">
            <Button size="sm">+ Marathon</Button>
          </Link>
        )}
        <Link to={`/quest/new?tier=${file.tier}${file.week ? `&week=${file.week}` : ''}`}>
          <Button size="sm" variant="primary">
            + Quest
          </Button>
        </Link>
      </div>

      {shown.length === 0 ? (
        <EmptyState title={inFile.length ? 'Nothing matches that filter' : 'No quests in this file yet'}>
          {!inFile.length && 'Add one, generate a batch, or pull some in from the library.'}
        </EmptyState>
      ) : (
        <div className="space-y-1">
          {shown.map((quest) => {
            const showSection = quest.section && quest.section !== lastSection
            lastSection = quest.section
            return (
              <div key={quest.uid}>
                {showSection && (
                  <p className="mt-4 mb-1 font-mono text-xs text-ink-600">── {quest.section} ──</p>
                )}
                <QuestRow
                  quest={quest}
                  issues={issuesByQuest.get(quest.uid) ?? 0}
                  targets={targets}
                  onOpen={() => navigate(`/quest/${quest.uid}`)}
                  onToggle={() => updateQuest(quest.uid, { enabled: !quest.enabled })}
                  onDuplicate={() => {
                    const uid = duplicateQuest(quest.uid)
                    if (uid) navigate(`/quest/${uid}`)
                  }}
                  onRemove={() => removeQuest(quest.uid)}
                  onMoveUp={() => reorderQuest(quest.uid, -1)}
                  onMoveDown={() => reorderQuest(quest.uid, 1)}
                  onMove={(tier, week) => moveQuest(quest.uid, tier, week)}
                />
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function QuestRow({
  quest,
  issues,
  targets,
  onOpen,
  onToggle,
  onDuplicate,
  onRemove,
  onMoveUp,
  onMoveDown,
  onMove,
}: {
  quest: Quest
  issues: number
  targets: ReturnType<typeof placements>
  onOpen: () => void
  onToggle: () => void
  onDuplicate: () => void
  onRemove: () => void
  onMoveUp: () => void
  onMoveDown: () => void
  onMove: (tier: Tier, week?: number) => void
}) {
  const objective = quest.item.lore.find((l) => l.includes('%required_progress%')) ?? ''
  return (
    <Card className={quest.enabled ? 'p-2' : 'p-2 opacity-45'}>
      <div className="flex items-center gap-3">
        <span className="w-14 shrink-0 text-right font-mono text-xs text-ink-400">{quest.key}</span>
        {quest.tier === 'marathon' && <Badge tone="warn">marathon</Badge>}
        <ItemIcon id={quest.item.material} size={24} />
        <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left">
          <span className="block truncate text-sm font-medium">{quest.name}</span>
          <span className="block truncate text-xs text-ink-400">
            <span className="font-mono text-grass-400">
              {quest.steps?.length ? `${quest.steps.length} steps` : quest.type}
            </span>
            {quest.variables.length > 0 && <> · {quest.variables.join(', ')}</>}
            {objective && <> · {stripColors(objective)}</>}
          </span>
        </button>

        <span className="hidden shrink-0 font-mono text-xs text-ink-400 sm:inline">
          {quest.requiredProgress?.toLocaleString() ?? '—'}
        </span>
        <span className="shrink-0 font-mono text-xs text-gold-400">{quest.points ?? 0}p</span>
        {issues > 0 && <Badge tone="warn">{issues}</Badge>}

        <div className="flex shrink-0 items-center gap-0.5">
          <Button size="sm" variant="ghost" onClick={onMoveUp} title="Move up">
            ↑
          </Button>
          <Button size="sm" variant="ghost" onClick={onMoveDown} title="Move down">
            ↓
          </Button>
          <Select
            value=""
            title="Move to another file"
            onChange={(e) => {
              const target = targets.find((t) => t.id === e.target.value)
              if (target) onMove(target.tier, target.week)
            }}
            className="w-24 !py-1 text-xs"
          >
            <option value="">move…</option>
            {targets.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </Select>
          <Button size="sm" variant="ghost" onClick={onToggle} title={quest.enabled ? 'Disable' : 'Enable'}>
            {quest.enabled ? '◉' : '○'}
          </Button>
          <Button size="sm" variant="ghost" onClick={onDuplicate} title="Duplicate">
            ⧉
          </Button>
          <Button size="sm" variant="ghost" onClick={onRemove} title="Delete">
            ✕
          </Button>
        </div>
      </div>
    </Card>
  )
}
