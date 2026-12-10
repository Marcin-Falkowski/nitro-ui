import { expect, test } from 'bun:test'
import { mkdtemp, rm, readFile, writeFile, mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { build, type Plugin } from 'rolldown'
import { buildOptions } from '../src/buildOptions'

const widgetsDir = resolve(import.meta.dir, '../../../apps/widgets-example/widgets')
const evidence = process.env.EVIDENCE_DIR ?? tmpdir()

async function importsOf(file: string): Promise<string[]> {
  const dir = await mkdtemp(join(tmpdir(), 'nitro-widget-probe-'))
  try {
    const entry = join(dir, 'entry.ts')
    await writeFile(entry, `import widget from ${JSON.stringify(join(widgetsDir, file))}\n;(globalThis as any).probe = widget\n`)
    const input = buildOptions(entry, { platform: 'ios', assetCatalog: join(dir, 'assets') })
    let imported: string[] | undefined
    const probe: Plugin = {
      name: 'probe',
      generateBundle(_options, bundle) {
        for (const output of Object.values(bundle)) {
          if (output.type !== 'chunk') continue
          for (const id of output.moduleIds) {
            if (id.replaceAll('\\', '/').endsWith('/' + file)) {
              const info = this.getModuleInfo(id)
              imported = [...(info?.importedIds ?? [])]
            }
          }
        }
      },
    }
    const plugins = Array.isArray(input.plugins) ? input.plugins : [input.plugins]
    await build({ ...input, plugins: [...plugins, probe], write: false, output: { format: 'iife', name: 'Probe' } })
    if (imported === undefined) throw new Error(`probe did not see module ${file}`)
    const rel = imported.map((id) => id.replace(/^.*?\/(node_modules|packages|apps)\//, '$1/'))
    console.log(`[probe] ${file} imports:\n  ${rel.join('\n  ')}`)
    return imported
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

const reactRuntime = /[\\/]react[\\/].*(jsx|compiler)/
const widgetsRuntime = /nitro-ui-widgets[\\/]src[\\/]jsx-runtime\.ts$/

for (const file of ['Agenda.widget.tsx', 'Week.widget.tsx', 'Focus.activity.tsx']) {
  test(`app build: ${file} uses the widgets JSX runtime and skips the React Compiler`, async () => {
    const imported = await importsOf(file)
    expect(imported.filter((id) => reactRuntime.test(id))).toEqual([])
    expect(imported.some((id) => widgetsRuntime.test(id))).toBe(true)
  }, 120_000)
}

test('dev server: refresh transform honours the injected pragma for Agenda.widget.tsx', async () => {
  const { widgetSources } = await import('../src/widgetSources')
  const { refreshPlugin } = await import('../src/refreshPlugin')
  const id = join(widgetsDir, 'Agenda.widget.tsx')
  const source = await readFile(id, 'utf8')
  const plugin = widgetSources()
  const handler = (plugin.transform as any).handler
  const injected = handler.call({}, source, id)
  const step1 = injected?.code ?? source
  const out = await (refreshPlugin.transform as any).call({ error(e: unknown) { throw e } }, step1, id)
  await mkdir(evidence, { recursive: true })
  await writeFile(join(evidence, 'agenda-dev-transform.js'), out.code)
  const importLines = (out.code as string).split('\n').filter((line) => line.includes('import ')).slice(0, 10)
  console.log(`[probe] dev transform imports:\n  ${importLines.join('\n  ')}`)
  expect(out.code).toContain('nitro-ui-widgets/jsx-dev-runtime')
  expect(out.code).not.toContain('react/jsx-dev-runtime')
}, 60_000)
