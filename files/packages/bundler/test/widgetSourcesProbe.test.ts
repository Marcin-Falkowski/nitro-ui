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
    console.log('nitro-ui-widgets jsx modules:', ids.filter((id) => /nitro-ui-widgets\/src\/jsx/.test(id)))
    console.log('widget module code:\n' + widgetCode)
    // Control: ordinary app component is still compiled by the React Compiler with React's JSX runtime.
    expect(plainCode).toContain('import_compiler_runtime')
    expect(plainCode).toContain('import_jsx_runtime')
    // Widget file: not processed by the React Compiler.
    expect(widgetCode).not.toContain('import_compiler_runtime')
    // Widget file: JSX does not go through React's CJS jsx-runtime.
    expect(widgetCode).not.toContain('import_jsx_runtime')
    expect(widgetCode).toMatch(/\bjsx\w*\(/)
    console.log('ALL ASSERTIONS PASSED')
  } finally {
    await rm(catalog, { recursive: true, force: true })
  }
}, 60000)
