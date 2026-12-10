import { test, expect } from 'bun:test'
import { readFile, rm, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { prepareAndroidWidgets } from '../packages/nitro-ui-cli/src/androidWidgets'

const root = join(process.cwd(), 'pr-tests/out')
const res = join(root, '.nitro/android/widgets-res')

const declarations: any[] = [
  { kind: 'alpha', displayName: 'Alpha & <b>', description: "It's ok", families: ['small', 'medium'], background: '#11223380' },
  { kind: 'beta.grad', displayName: { en: 'Beta', de: 'Beta DE' }, description: 'd', families: ['medium'], backgroundGradient: { colors: ['#FF000080', '#00FF00'] } },
  { kind: 'gamma', displayName: 'Gamma', description: 'g', families: ['large'], backgroundGradient: { colors: ['accent', '#000000'] } },
  { kind: 'delta', displayName: 'Delta', description: 'd', families: ['small'], background: 'blue' },
  { kind: 'epsilon', displayName: 'Eps', description: 'e', families: ['small'], background: '#abcdef' },
  { kind: 'ios-only', displayName: 'I', description: 'i', families: ['accessoryCircular'] },
]

async function exists(p: string) { try { await stat(p); return true } catch { return false } }
function bg(xml: string) { return /android:background="([^"]*)"/.exec(xml)?.[1] }

test('generates preview layouts and wires previewLayout', async () => {
  await rm(root, { recursive: true, force: true })
  await prepareAndroidWidgets(root, { widgets: 'widgets', scheme: 'myapp', android: { project: 'android' } } as any, declarations)
  const expected: Record<string, string> = {
    nitro_widget_alpha: '#80112233',
    nitro_widget_beta_grad: '#80FF0000',
    nitro_widget_gamma: '#1C2434',
    nitro_widget_delta: '#1C2434',
    nitro_widget_epsilon: '#abcdef',
  }
  for (const [name, color] of Object.entries(expected)) {
    const layout = await readFile(join(res, 'layout', `${name}_preview.xml`), 'utf8')
    const provider = await readFile(join(res, 'xml', `${name}.xml`), 'utf8')
    console.log(`${name}: background=${bg(layout)} previewLayout=${/previewLayout="([^"]*)"/.exec(provider)?.[1]}`)
    expect(bg(layout)).toBe(color)
    expect(provider).toContain(`android:previewLayout="@layout/${name}_preview"`)
    expect(layout).toContain(`@string/${name}_label`)
    expect(layout).toContain(`@string/${name}_description`)
  }
  expect(await exists(join(res, 'layout', 'nitro_widget_ios_only_preview.xml'))).toBe(false)
  expect(await exists(join(res, 'xml', 'nitro_widget_ios_only.xml'))).toBe(false)
})
