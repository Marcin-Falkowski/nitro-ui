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
  let full = ''
  try {
    const result = await bundle(entry, undefined, { assetCatalog: catalog, platform: 'ios' })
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
  const nitroJsx = ids.filter((id) => /nitro-ui-(widgets|swiftui)\/.*jsx-runtime/.test(id))
  console.log('nitro jsx-runtime modules:', nitroJsx.map((id) => id.split('/packages/').pop()))
  console.log('react jsx modules:', ids.filter((id) => /react-jsx(-dev)?-runtime/.test(id)).map((id) => id.split('node_modules/').pop()))
  expect(widgetId).toBeDefined()
  expect(activityId).toBeDefined()
  expect(appId).toBeDefined()
  const widgetCode = modules[widgetId!]!
  const activityCode = modules[activityId!]!
  const appCode = modules[appId!]!
  const usesReactJsx = (code: string) => /import_jsx_runtime\.jsxs?\)/.test(code)
  console.log('--- Week.widget.tsx ---\n' + widgetCode.slice(0, 500))
  console.log('--- app.tsx ---\n' + appCode.slice(0, 500))
  console.log('memo cache: app', /\$\[\d+\]/.test(appCode), 'widget', /\$\[\d+\]/.test(widgetCode), 'activity', /\$\[\d+\]/.test(activityCode))
  console.log('react jsx used: app', usesReactJsx(appCode), 'widget', usesReactJsx(widgetCode), 'activity', usesReactJsx(activityCode))
  expect(/\$\[\d+\]/.test(appCode)).toBe(true)
  expect(usesReactJsx(appCode)).toBe(true)
  expect(/\$\[\d+\]/.test(widgetCode)).toBe(false)
  expect(/\$\[\d+\]/.test(activityCode)).toBe(false)
  expect(usesReactJsx(widgetCode)).toBe(false)
  expect(usesReactJsx(activityCode)).toBe(false)
  expect(nitroJsx.length).toBeGreaterThan(0)
})
