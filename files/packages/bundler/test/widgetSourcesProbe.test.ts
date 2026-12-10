import { expect, test } from 'bun:test'
import { mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { bundle } from '../src/bundle'

const entry = resolve(import.meta.dir, '../../../apps/widgets-example/probe/app.ts')
const evidence = process.env.EVIDENCE_DIR ?? tmpdir()

test('app bundle compiles *.widget.tsx with the widgets JSX runtime and without the React Compiler', async () => {
  const catalog = await mkdtemp(join(tmpdir(), 'nitro-widget-probe-'))
  try {
    const result = await bundle(entry, undefined, { assetCatalog: catalog })
    const modules: Record<string, string> = {}
    for (const output of result.output) {
      if (output.type !== 'chunk') continue
      for (const [id, info] of Object.entries(output.modules)) modules[id] = info.code ?? ''
    }
    const ids = Object.keys(modules)
    await mkdir(evidence, { recursive: true })
    await writeFile(join(evidence, 'modules.txt'), ids.join('\n'))
    const widgetId = ids.find((id) => id.endsWith('/Probe.widget.tsx'))
    const plainId = ids.find((id) => id.endsWith('/probe/Plain.tsx'))
    expect(widgetId).toBeDefined()
    expect(plainId).toBeDefined()
    const widgetCode = modules[widgetId!]!
    const plainCode = modules[plainId!]!
    await writeFile(join(evidence, 'widget-module.js'), widgetCode)
    await writeFile(join(evidence, 'plain-module.js'), plainCode)
    const widgetsRuntime = ids.filter((id) => /nitro-ui-widgets\/src\/jsx-runtime\.ts$/.test(id))
    console.log('widgets jsx-runtime modules:', widgetsRuntime)
    console.log('compiler-runtime modules:', ids.filter((id) => id.includes('compiler-runtime')))
    console.log('widget module code:\n' + widgetCode)
    console.log('plain module code (first 400 chars):\n' + plainCode.slice(0, 400))
    // Control: ordinary app component is still compiled by the React Compiler.
    expect(plainCode).toContain('_c(')
    // Widget file: no compiler memo cache.
    expect(widgetCode).not.toContain('_c(')
    // Widget JSX uses the nitro-ui-widgets automatic runtime.
    expect(widgetsRuntime.length).toBeGreaterThan(0)
  } finally {
    await rm(catalog, { recursive: true, force: true })
  }
}, 60000)
