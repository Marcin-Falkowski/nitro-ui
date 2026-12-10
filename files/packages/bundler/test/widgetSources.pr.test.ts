import { expect, test } from 'bun:test'
import { mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { bundle } from '../src/bundle'

const evidence = process.env.EVIDENCE_DIR ?? tmpdir()
const entry = resolve(import.meta.dir, '../../../apps/widgets-example/src/__pr__/app.tsx')

test('app bundle compiles widget/activity files with the widgets JSX runtime and skips the React Compiler', async () => {
  const catalog = await mkdtemp(join(tmpdir(), 'pr-widget-'))
  const modules: Record<string, string> = {}
  try {
    const result = await bundle(entry, undefined, { assetCatalog: catalog, platform: 'ios' })
    let full = ''
    for (const out of result.output) {
      if (out.type !== 'chunk') continue
      full += out.code
      for (const [id, m] of Object.entries(out.modules)) modules[id] = (m as any).code ?? ''
    }
    await mkdir(evidence, { recursive: true })
    await writeFile(join(evidence, 'bundle.js'), full)
    await writeFile(join(evidence, 'modules.txt'), Object.keys(modules).join('\n'))
  } finally {
    await rm(catalog, { recursive: true, force: true })
  }
  const ids = Object.keys(modules)
  const find = (suffix: string) => ids.find((id) => id.endsWith(suffix))
  const widgetId = find('__pr__/Week.widget.tsx')
  const activityId = find('__pr__/Ticker.activity.tsx')
  const appId = find('__pr__/app.tsx')
  const widgetsRuntime = ids.filter((id) => /nitro-ui-widgets\/src\/jsx-runtime\.ts$/.test(id))
  console.log('widgets jsx-runtime modules:', widgetsRuntime.map((id) => id.split('/packages/')[1] ?? id))
  console.log('react jsx modules:', ids.filter((id) => /react-jsx(-dev)?-runtime/.test(id)).map((id) => id.split('node_modules/').pop()))
  expect(widgetId).toBeDefined()
  expect(activityId).toBeDefined()
  expect(appId).toBeDefined()
  const widgetCode = modules[widgetId!]!
  const activityCode = modules[activityId!]!
  const appCode = modules[appId!]!
  console.log('--- Week.widget.tsx ---\n' + widgetCode.slice(0, 600))
  console.log('--- Ticker.activity.tsx ---\n' + activityCode.slice(0, 400))
  console.log('app.tsx compiled by React Compiler:', /\$\[\d+\]/.test(appCode))
  console.log('widget has memo cache:', /\$\[\d+\]/.test(widgetCode), 'activity has memo cache:', /\$\[\d+\]/.test(activityCode))
  expect(/\$\[\d+\]/.test(appCode)).toBe(true)
  expect(/\$\[\d+\]/.test(widgetCode)).toBe(false)
  expect(/\$\[\d+\]/.test(activityCode)).toBe(false)
  expect(widgetsRuntime.length).toBeGreaterThan(0)
})
