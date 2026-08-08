import { useEffect, useMemo, useRef, useState } from 'react'
import type { VariableKind } from '../data/actions'
import { matchingGroups, search, type RegistryEntry } from '../lib/registry'
import { ItemIcon } from './ItemIcon'
import { cx } from './ui'

interface Props {
  kind: VariableKind
  value: string[]
  onChange: (next: string[]) => void
  multiple?: boolean
  placeholder?: string
  /** Show icons next to results (materials only). */
  icons?: boolean
}

/**
 * Searchable combobox over the Minecraft registries. Accepts values that
 * aren't in the registry too — server-side custom items are a thing — but
 * flags them so a typo is obvious.
 */
export function RegistryPicker({
  kind,
  value,
  onChange,
  multiple = true,
  placeholder = 'Search…',
  icons = true,
}: Props) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [highlight, setHighlight] = useState(0)
  const boxRef = useRef<HTMLDivElement>(null)

  const results = useMemo(() => search(kind, query, 80), [kind, query])
  const groups = useMemo(() => matchingGroups(kind, query).slice(0, 4), [kind, query])

  useEffect(() => setHighlight(0), [query, kind])

  useEffect(() => {
    if (!open) return
    const onClickOutside = (event: MouseEvent) => {
      if (!boxRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [open])

  const commit = (id: string) => {
    const clean = id.trim().toLowerCase()
    if (!clean) return
    if (multiple) {
      // The query survives, so a search like "button" can be picked from
      // repeatedly without retyping it.
      if (!value.includes(clean)) onChange([...value, clean])
    } else {
      onChange([clean])
      setQuery('')
      setOpen(false)
    }
  }

  const addMany = (ids: string[]) => {
    onChange([...value, ...ids.filter((id) => !value.includes(id))])
  }

  const remove = (id: string) => onChange(value.filter((v) => v !== id))

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
      setHighlight((h) => Math.min(h + 1, results.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setHighlight((h) => Math.max(h - 1, 0))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const pick = results[highlight]
      commit(pick ? pick.id : query)
    } else if (event.key === 'Backspace' && !query && value.length) {
      remove(value[value.length - 1])
    } else if (event.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div ref={boxRef} className="relative">
      <div
        className="flex min-h-9 flex-wrap items-center gap-1 rounded-lg border border-ink-600 bg-ink-850 px-2 py-1 focus-within:border-grass-400"
        onClick={() => setOpen(true)}
      >
        {value.map((id) => (
          <Chip key={id} id={id} kind={kind} icons={icons} onRemove={() => remove(id)} />
        ))}
        <input
          value={query}
          placeholder={value.length ? '' : placeholder}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className="min-w-24 flex-1 bg-transparent py-0.5 text-sm text-ink-50 outline-none"
        />
      </div>

      {open && (
        <div className="absolute z-30 mt-1 max-h-72 w-full overflow-y-auto rounded-lg border border-ink-600 bg-ink-900 shadow-2xl">
          {multiple && (groups.length > 0 || results.length > 1) && (
            <div className="sticky top-0 flex flex-wrap gap-1 border-b border-ink-700 bg-ink-900 px-2 py-1.5">
              {groups.map((group) => (
                <button
                  key={group.tag}
                  type="button"
                  onClick={() => addMany(group.ids)}
                  className="rounded border border-grass-500/40 bg-grass-500/10 px-2 py-0.5 text-xs text-grass-400 hover:bg-grass-500/20"
                >
                  {group.label}
                  <span className="ml-1 text-ink-400">{group.ids.length}</span>
                </button>
              ))}
              {results.length > 1 && (
                <button
                  type="button"
                  onClick={() => addMany(results.map((e) => e.id))}
                  className="rounded border border-ink-600 bg-ink-800 px-2 py-0.5 text-xs text-ink-200 hover:bg-ink-700"
                >
                  Add all {results.length} matches
                </button>
              )}
            </div>
          )}
          {results.length === 0 && (
            <button
              type="button"
              onClick={() => commit(query)}
              className="block w-full px-3 py-2 text-left text-sm text-ink-200 hover:bg-ink-800"
            >
              Use <span className="font-mono text-gold-400">{query}</span> as a custom value
            </button>
          )}
          {results.map((entry, i) => (
            <Row
              key={entry.id}
              entry={entry}
              icons={icons && kind !== 'entity' && kind !== 'projectile'}
              selected={value.includes(entry.id)}
              active={i === highlight}
              onPick={() => commit(entry.id)}
              onHover={() => setHighlight(i)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function Row({
  entry,
  icons,
  selected,
  active,
  onPick,
  onHover,
}: {
  entry: RegistryEntry
  icons: boolean
  selected: boolean
  active: boolean
  onPick: () => void
  onHover: () => void
}) {
  return (
    <button
      type="button"
      onMouseEnter={onHover}
      onClick={onPick}
      className={cx(
        'flex w-full items-center gap-2 px-2 py-1.5 text-left text-sm',
        active ? 'bg-ink-800' : 'bg-transparent',
        selected && 'text-grass-400',
      )}
    >
      {icons && <ItemIcon id={entry.id} size={20} />}
      <span className="flex-1 truncate">{entry.name}</span>
      <span className="truncate font-mono text-xs text-ink-400">{entry.id}</span>
      {entry.meta && <span className="text-[10px] text-ink-600">{entry.meta}</span>}
    </button>
  )
}

function Chip({
  id,
  kind,
  icons,
  onRemove,
}: {
  id: string
  kind: VariableKind
  icons: boolean
  onRemove: () => void
}) {
  const known = search(kind, id, 1).some((e) => e.id === id)
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-xs',
        known ? 'border-ink-600 bg-ink-800 text-ink-50' : 'border-gold-400/50 bg-gold-400/10 text-gold-400',
      )}
      title={known ? id : `${id} is not in the ${kind} registry`}
    >
      {icons && kind !== 'entity' && kind !== 'projectile' && <ItemIcon id={id} size={16} />}
      <span className="font-mono">{id}</span>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          onRemove()
        }}
        className="text-ink-400 hover:text-red-300"
      >
        ×
      </button>
    </span>
  )
}
