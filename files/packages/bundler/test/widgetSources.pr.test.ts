import { expect, test } from 'bun:test'
import { mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { bundle } from '../src/bundle'
import { refreshPlugin } from '../src/refreshPlugin'

const evidence = process.env.EVIDENCE_DIR ?? tmpdir()
const entry = resolve(import.meta.dir, 'fixtures/widgetSources/app.tsx')

async function build() {
  const catalog = await mkdtemp(join(tmpdir(), 'pr-widget-'))
  try {
    const result = await bundle(entry, undefined, { assetCatalog: catalog, platform: 'ios' })
    const modules: Record<string, string> = {}
    let full = ''
    for (const out of result.output) {
      if (out.type !== 'chunk') continue
      full += out.code
      for (const [id, m] of Object.entries(out.modules)) modules[id] = (m as any).code ?? ''
    }
    await mkdir(evidence, { recursive: true })
    await writeFile(join(evidence, 'bundle.js'), full)
    await writeFile(join(evidence, 'modules.txt'), Object.keys(modules).join('\n'))
    return { modules, full }
  } finally {
    await rm(catalog, { recursive: true, force: true })
  }
}

test('app bundle compiles *.widget.tsx with the widgets JSX runtime and skips the React Compiler', async () => {
  const { modules } = await build()
  const ids = Object.keys(modules)
  const widgetId = ids.find((id) => id.endsWith('Week.widget.tsx'))
  const appId = ids.find((id) => id.endsWith('widgetSources/app.tsx'))
  console.log('widgets runtime modules:', ids.filter((id) => /nitro-ui-(widgets|swiftui)\//.test(id)).map((id) => id.split('/packages/')[1] ?? id))
  console.log('react jsx modules:', ids.filter((id) => /react-jsx(-dev)?-runtime/.test(id)).map((id) => id.split('node_modules/')[1] ?? id))
  expect(widgetId).toBeDefined()
  expect(appId).toBeDefined()
  const widgetCode = modules[widgetId!]!
  const appCode = modules[appId!]!
  console.log('--- Week.widget.tsx rendered ---\n' + widgetCode.slice(0, 800))
  console.log('--- app.tsx rendered ---\n' + appCode.slice(0, 800))
  // Control: the app's own component goes through the React Compiler.
  expect(/\$\[\d+\]/.test(appCode)).toBe(true)
  // Widget module: no compiler memo cache.
  expect(/\$\[\d+\]/.test(widgetCode)).toBe(false)
  // Widget JSX goes through the nitro-ui-widgets runtime.
  expect(ids.some((id) => /nitro-ui-widgets\/src\/jsx-runtime\.ts$/.test(id))).toBe(true)
})

test('dev refresh transform honours a first-line @jsxImportSource pragma', async () => {
  const source = "/** @jsxImportSource nitro-ui-widgets */ function Box(p: any) { return null }\nexport default function W() { return <Box a={1} /> }\n"
  const ctx = { error(e: unknown) { throw e } }
  const out: any = await (refreshPlugin.transform as any).call(ctx, source, '/tmp/x/W.widget.tsx')
  console.log('--- dev transform ---\n' + out.code.slice(0, 600))
  expect(out.code).toContain('nitro-ui-widgets/jsx-dev-runtime')
  expect(out.code).not.toContain('react/jsx-dev-runtime')
})
