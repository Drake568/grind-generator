import { HashRouter, NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { Overview } from './pages/Overview'
import { FileView } from './pages/FileView'
import { QuestEditor } from './pages/QuestEditor'
import { Library } from './pages/Library'
import { BulkGenerator } from './pages/BulkGenerator'
import { TemplatesPage } from './pages/TemplatesPage'
import { ExportImport } from './pages/ExportImport'
import { useGrind } from './store/useGrind'
import { MC_VERSION } from './lib/registry'
import { cx } from './components/ui'

const NAV = [
  { to: '/', label: 'Overview', end: true },
  { to: '/library', label: 'Library' },
  { to: '/bulk', label: 'Bulk generate' },
  { to: '/templates', label: 'Templates' },
  { to: '/export', label: 'Export' },
]

function Shell() {
  const grindName = useGrind((s) => s.settings.grindName)
  const questCount = useGrind((s) => s.quests.length)
  const libraryCount = useGrind((s) => s.library.length)

  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-20 border-b border-ink-700 bg-ink-900/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3">
          <NavLink to="/" className="flex items-baseline gap-2">
            <span className="text-lg font-semibold tracking-tight">⛏ Grind Generator</span>
            <span className="text-sm text-ink-400">{grindName}</span>
          </NavLink>
          <nav className="flex flex-1 items-center gap-1">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cx(
                    'rounded-lg px-3 py-1.5 text-sm transition-colors',
                    isActive ? 'bg-ink-800 text-ink-50' : 'text-ink-400 hover:text-ink-50',
                  )
                }
              >
                {item.label}
                {item.to === '/library' && libraryCount > 0 && (
                  <span className="ml-1.5 text-xs text-ink-600">{libraryCount}</span>
                )}
              </NavLink>
            ))}
          </nav>
          <span className="text-xs text-ink-600">
            {questCount} quests · MC {MC_VERSION}
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-6">
        <Routes>
          <Route path="/" element={<Overview />} />
          <Route path="/file/:fileId" element={<FileView />} />
          <Route path="/quest/new" element={<QuestEditor />} />
          <Route path="/quest/:uid" element={<QuestEditor />} />
          <Route path="/library" element={<Library />} />
          <Route path="/bulk" element={<BulkGenerator />} />
          <Route path="/templates" element={<TemplatesPage />} />
          <Route path="/export" element={<ExportImport />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

export default function App() {
  return (
    <HashRouter>
      <Shell />
    </HashRouter>
  )
}
