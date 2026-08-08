import { useEffect, useMemo, useRef, useState } from 'react'
import { ACTIONS, getAction } from '../data/actions'
import { cx } from './ui'

/** Searchable dropdown over the ~140 BattlePass action types. */
export function ActionPicker({
  value,
  onChange,
}: {
  value: string
  onChange: (type: string) => void
}) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)
  const action = getAction(value)

  useEffect(() => {
    if (!open) return
    const close = (event: MouseEvent) => {
      if (!boxRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return ACTIONS
    return ACTIONS.filter(
      (a) =>
        a.id.includes(needle) ||
        a.label.toLowerCase().includes(needle) ||
        a.plugin?.toLowerCase().includes(needle),
    )
  }, [query])

  const internal = results.filter((a) => a.group === 'internal')
  const external = results.filter((a) => a.group === 'external')

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((o) => !o)
          setQuery('')
        }}
        className="flex w-full items-center justify-between rounded-lg border border-ink-600 bg-ink-850 px-3 py-1.5 text-left text-sm"
      >
        <span className="truncate">
          <span className="font-mono text-grass-400">{value || 'choose an action'}</span>
          {action && <span className="ml-2 text-ink-400">{action.label}</span>}
        </span>
        <span className="text-ink-400">▾</span>
      </button>

      {open && (
        <div className="absolute z-30 mt-1 w-full rounded-lg border border-ink-600 bg-ink-900 shadow-2xl">
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search actions or plugins…"
            className="w-full border-b border-ink-700 bg-transparent px-3 py-2 text-sm outline-none"
          />
          <div className="max-h-80 overflow-y-auto">
            {[
              ['Internal', internal] as const,
              ['Plugin actions', external] as const,
            ].map(([label, list]) =>
              list.length ? (
                <div key={label}>
                  <div className="sticky top-0 bg-ink-850 px-3 py-1 text-[10px] font-semibold tracking-wider text-ink-400 uppercase">
                    {label}
                  </div>
                  {list.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => {
                        onChange(a.id)
                        setOpen(false)
                      }}
                      className={cx(
                        'flex w-full items-baseline gap-2 px-3 py-1.5 text-left text-sm hover:bg-ink-800',
                        a.id === value && 'text-grass-400',
                      )}
                    >
                      <span className="font-mono text-xs">{a.id}</span>
                      <span className="flex-1 truncate text-ink-400">{a.label}</span>
                      {a.plugin && <span className="text-[10px] text-ink-600">{a.plugin}</span>}
                    </button>
                  ))}
                </div>
              ) : null,
            )}
            {!results.length && (
              <p className="px-3 py-4 text-sm text-ink-400">
                No match. You can still type a custom type in the field below.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
