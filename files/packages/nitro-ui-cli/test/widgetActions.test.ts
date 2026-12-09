import { expect, test } from 'bun:test'
import { widgetsSwiftSource } from '../src/widgets'

const count = (s: string, needle: string) => s.split(needle).length - 1
const install = 'MainActor.assumeIsolated { nitroInstallActions() }'

test('static-only bundle installs actions once and declares intents once', () => {
  const src = widgetsSwiftSource([{ kind: 'agenda', displayName: 'A', description: 'd', families: ['small'] } as any])
  expect(count(src, install)).toBe(1)
  expect(count(src, 'struct NitroWidgetButtonIntent: AppIntent')).toBe(1)
  expect(count(src, 'struct NitroWidgetToggleIntent: AppIntent')).toBe(1)
})

test('configurable widgets: both bundles install actions', () => {
  const src = widgetsSwiftSource([
    { kind: 'agenda', displayName: 'A', description: 'd', families: ['small'] } as any,
    { kind: 'week', displayName: 'W', description: 'd', families: ['medium'], parameters: [{ name: 'compact', title: 'Compact', type: 'boolean', default: false }] } as any,
  ])
  expect(count(src, install)).toBe(2)
  expect(src).toContain('struct NitroUIConfigurableWidgetBundle: WidgetBundle {\n  init()')
  expect(src).toContain('struct NitroUIStaticWidgetBundle: WidgetBundle {\n  init()')
  expect(count(src, 'struct NitroWidgetButtonIntent')).toBe(1)
})
