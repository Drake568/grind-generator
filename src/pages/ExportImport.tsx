import { useMemo, useState } from 'react'
import JSZip from 'jszip'
import { useGrind } from '../store/useGrind'
import { questFiles, questsInFile } from '../lib/files'
import { serializeFile } from '../lib/yaml/serialize'
import { Button, Card, Field, Select } from '../components/ui'
import type { Tier } from '../types'

function download(name: string, contents: string, mime = 'text/yaml') {
  const url = URL.createObjectURL(new Blob([contents], { type: mime }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
}

export function ExportImport() {
  const { settings, quests, library, importText, replaceAll, resetGrind } = useGrind()
  const files = questFiles(settings)
  const [active, setActive] = useState(files[0]?.id ?? 'daily')
  const [importTarget, setImportTarget] = useState('daily')
  const [status, setStatus] = useState<string | null>(null)

  const rendered = useMemo(
    () =>
      files.map((file) => ({
        file,
        text: serializeFile(questsInFile(quests, file), {
          actionsVersion: settings.actionsVersion,
        }),
        count: questsInFile(quests, file).length,
      })),
    [files, quests, settings.actionsVersion],
  )

  const current = rendered.find((r) => r.file.id === active) ?? rendered[0]

  const downloadZip = async () => {
    const zip = new JSZip()
    for (const entry of rendered) zip.file(entry.file.fileName, entry.text)
    const blob = await zip.generateAsync({ type: 'blob' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${settings.grindName.replace(/\s+/g, '-').toLowerCase() || 'grind'}-quests.zip`
    link.click()
    URL.revokeObjectURL(url)
  }

  const importFiles = async (fileList: FileList) => {
    const target = files.find((f) => f.id === importTarget)
    let added = 0
    const errors: string[] = []
    for (const file of Array.from(fileList)) {
      const inferred = files.find((f) => file.name.startsWith(f.fileName.replace('-quests.yml', '')))
      const placement = inferred ?? target
      const result = importText(await file.text(), {
        into: 'grind',
        tier: placement?.tier as Tier | undefined,
        week: placement?.week,
      })
      added += result.added
      errors.push(...result.errors)
    }
    setStatus(`Imported ${added} quests.${errors.length ? ` ${errors.length} problems: ${errors[0]}` : ''}`)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold">Export &amp; import</h1>
        <div className="flex-1" />
        <Button variant="primary" onClick={downloadZip}>
          Download all {rendered.length} files (.zip)
        </Button>
        <Button
          onClick={() =>
            download(
              'grind-generator-workspace.json',
              JSON.stringify({ settings, quests, library }, null, 2),
              'application/json',
            )
          }
        >
          Export workspace JSON
        </Button>
      </div>

      {status && <p className="text-sm text-grass-400">{status}</p>}

      <Card className="p-4">
        <h2 className="mb-3 text-sm font-semibold">Import</h2>
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Put quests into" className="w-48" hint="Overridden when the filename matches.">
            <Select value={importTarget} onChange={(e) => setImportTarget(e.target.value)}>
              {files.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </Select>
          </Field>
          <label className="cursor-pointer rounded-lg border border-ink-600 bg-ink-800 px-3 py-1.5 text-sm hover:bg-ink-700">
            Choose .yml files
            <input
              type="file"
              accept=".yml,.yaml,text/yaml"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files) void importFiles(e.target.files)
                e.target.value = ''
              }}
            />
          </label>
          <label className="cursor-pointer rounded-lg border border-ink-600 bg-ink-800 px-3 py-1.5 text-sm hover:bg-ink-700">
            Restore workspace JSON
            <input
              type="file"
              accept="application/json"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (!file) return
                try {
                  const data = JSON.parse(await file.text())
                  replaceAll(data)
                  setStatus(`Restored ${data.quests?.length ?? 0} quests and ${data.library?.length ?? 0} library entries.`)
                } catch (error) {
                  setStatus(`That file isn't a workspace export: ${(error as Error).message}`)
                }
              }}
            />
          </label>
          <div className="flex-1" />
          <Button
            variant="danger"
            onClick={() => {
              if (confirm('Remove every quest from the current grind? The library is kept.')) {
                resetGrind()
                setStatus('Cleared the current grind.')
              }
            }}
          >
            Clear current grind
          </Button>
        </div>
      </Card>

      <div className="flex flex-wrap gap-1">
        {rendered.map((entry) => (
          <button
            key={entry.file.id}
            type="button"
            onClick={() => setActive(entry.file.id)}
            className={
              entry.file.id === active
                ? 'rounded-lg border border-grass-500/50 bg-grass-500/15 px-3 py-1.5 text-sm text-grass-400'
                : 'rounded-lg border border-ink-700 px-3 py-1.5 text-sm text-ink-400 hover:text-ink-50'
            }
          >
            {entry.file.fileName}
            <span className="ml-2 text-xs text-ink-600">{entry.count}</span>
          </button>
        ))}
      </div>

      {current && (
        <Card className="overflow-hidden">
          <div className="flex items-center gap-2 border-b border-ink-700 px-3 py-2">
            <span className="font-mono text-sm">{current.file.fileName}</span>
            <span className="text-xs text-ink-400">
              {current.text.split('\n').length} lines
            </span>
            <div className="flex-1" />
            <Button
              size="sm"
              onClick={() => {
                void navigator.clipboard.writeText(current.text)
                setStatus(`Copied ${current.file.fileName} to the clipboard.`)
              }}
            >
              Copy
            </Button>
            <Button size="sm" onClick={() => download(current.file.fileName, current.text)}>
              Download
            </Button>
          </div>
          <pre className="max-h-[32rem] overflow-auto px-3 py-2 font-mono text-xs leading-relaxed text-ink-200">
            {current.text}
          </pre>
        </Card>
      )}
    </div>
  )
}
