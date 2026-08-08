import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useGrind } from '../store/useGrind'
import { placements } from '../lib/files'
import { Badge, Button, Card, EmptyState, Select, TextInput } from '../components/ui'
import { ItemIcon } from '../components/ItemIcon'
import { stripColors } from '../lib/colors'

export function Library() {
  const { settings, library, addLibraryEntries, removeFromLibrary, saveToLibrary, quests, importText } =
    useGrind()
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [target, setTarget] = useState('daily')
  const [status, setStatus] = useState<string | null>(null)

  const targets = placements(settings)
  const types = useMemo(
    () => [...new Set(library.map((q) => q.type))].sort(),
    [library],
  )

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return library.filter((quest) => {
      if (typeFilter && quest.type !== typeFilter) return false
      if (!needle) return true
      return (
        quest.title.toLowerCase().includes(needle) ||
        quest.type.includes(needle) ||
        quest.variables.some((v) => v.includes(needle)) ||
        quest.tags.some((t) => t.includes(needle))
      )
    })
  }, [library, query, typeFilter])

  const toggle = (uid: string) =>
    setSelected((s) => (s.includes(uid) ? s.filter((u) => u !== uid) : [...s, uid]))

  const addSelected = () => {
    const placement = targets.find((t) => t.id === target)
    if (!placement || !selected.length) return
    addLibraryEntries(selected, placement.tier, placement.week)
    setStatus(
      `Added ${selected.length} quest${selected.length === 1 ? '' : 's'} to ${placement.label}.`,
    )
    setSelected([])
  }

  const importIntoLibrary = async (file: File) => {
    const result = importText(await file.text(), { into: 'library' })
    setStatus(
      result.added
        ? `Imported ${result.added} quests from ${file.name}.`
        : `Nothing imported from ${file.name}. ${result.errors.join(' ')}`,
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold">Quest library</h1>
        <span className="text-sm text-ink-400">
          {library.length} saved · reusable across grinds
        </span>
        <div className="flex-1" />
        <label className="cursor-pointer rounded-lg border border-ink-600 bg-ink-800 px-3 py-1.5 text-sm hover:bg-ink-700">
          Import .yml into library
          <input
            type="file"
            accept=".yml,.yaml,text/yaml"
            multiple
            className="hidden"
            onChange={(e) => {
              for (const file of Array.from(e.target.files ?? [])) void importIntoLibrary(file)
              e.target.value = ''
            }}
          />
        </label>
        <Button
          onClick={() => {
            quests.forEach((q) => saveToLibrary(q.uid))
            setStatus('Saved every quest in the current grind to the library.')
          }}
          disabled={!quests.length}
        >
          Save whole grind to library
        </Button>
      </div>

      {status && <p className="text-sm text-grass-400">{status}</p>}

      <Card className="flex flex-wrap items-end gap-3 p-3">
        <TextInput
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by title, action, or material…"
          className="w-72"
        />
        <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="w-52">
          <option value="">all actions</option>
          {types.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </Select>
        <div className="flex-1" />
        <span className="text-sm text-ink-400">{selected.length} selected</span>
        <Select value={target} onChange={(e) => setTarget(e.target.value)} className="w-48">
          {targets.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </Select>
        <Button variant="primary" onClick={addSelected} disabled={!selected.length}>
          Add to file
        </Button>
        <Button
          onClick={() => setSelected(shown.map((q) => q.uid))}
          disabled={!shown.length}
          variant="ghost"
        >
          Select all
        </Button>
      </Card>

      {shown.length === 0 ? (
        <EmptyState title={library.length ? 'Nothing matches' : 'The library is empty'}>
          {!library.length &&
            "Import last season's quest files above — every quest in them becomes reusable."}
        </EmptyState>
      ) : (
        <div className="space-y-1">
          {shown.map((quest) => {
            const objective = quest.item.lore.find((l) => l.includes('%required_progress%')) ?? ''
            return (
              <Card
                key={quest.uid}
                className={selected.includes(quest.uid) ? 'border-grass-500/60 p-2' : 'p-2'}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={selected.includes(quest.uid)}
                    onChange={() => toggle(quest.uid)}
                  />
                  <ItemIcon id={quest.item.material} size={24} />
                  <Link to={`/quest/${quest.uid}`} className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{quest.title}</span>
                    <span className="block truncate text-xs text-ink-400">
                      <span className="font-mono text-grass-400">{quest.type}</span>
                      {quest.variables.length > 0 && <> · {quest.variables.join(', ')}</>}
                      {objective && <> · {stripColors(objective)}</>}
                    </span>
                  </Link>
                  <Badge>{quest.tier}</Badge>
                  <span className="font-mono text-xs text-gold-400">{quest.points ?? 0}p</span>
                  <Button size="sm" variant="ghost" onClick={() => removeFromLibrary(quest.uid)}>
                    ✕
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
