import { expect, test } from 'bun:test'
import { cp, mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { prepareAndroidWidgets } from '../src/androidWidgets'
import { readAppConfig } from '../src/appConfig'
import { findWidgetFiles, readWidgetDeclarations } from '../src/widgets'

const root = resolve(import.meta.dir, '../../../apps/widgets-example')
const manifestPath = join(root, 'android/app/src/main/AndroidManifest.xml')
const out = join(root, '.nitro/android')
const evidence = process.env.EVIDENCE_DIR ?? '/tmp/evidence'
const initialManifest = `<?xml version="1.0" encoding="utf-8"?>\n<manifest xmlns:android="http://schemas.android.com/apk/res/android">\n  <application>\n  </application>\n</manifest>\n`

let prepared: Promise<void> | undefined
async function prepareOnce(): Promise<void> {
  if (prepared !== undefined) return prepared
  prepared = (async () => {
    await mkdir(dirname(manifestPath), { recursive: true })
    await writeFile(manifestPath, initialManifest)
    const config = await readAppConfig(root)
    const files = await findWidgetFiles(root, config.widgets)
    console.log('widget files:', files.map((f) => f.split('/').pop()).join(', '))
    const declarations = await readWidgetDeclarations(files)
    const run: (...args: unknown[]) => Promise<void> = prepareAndroidWidgets as never
    await run(root, config, declarations, files)
    await mkdir(evidence, { recursive: true })
    await cp(out, join(evidence, 'nitro-android'), { recursive: true }).catch(() => undefined)
    await cp(manifestPath, join(evidence, 'AndroidManifest.after.xml')).catch(() => undefined)
  })()
  return prepared
}

test('parameterized widget gets a configuration schema asset', async () => {
  await prepareOnce()
  const raw = await readFile(join(out, 'widgets-assets/NitroWidgetSchemas/week.json'), 'utf8')
  const schema = JSON.parse(raw)
  console.log('week.json:', JSON.stringify(schema))
  expect(schema.kind).toBe('week')
  expect(schema.displayName).toBe('Focus week')
  expect(schema.parameters.map((p: { name: string }) => p.name)).toEqual(['goal', 'theme'])
  expect(schema.parameters[0]).toMatchObject({ type: 'number', default: 25, title: 'Weekly goal (hours)' })
  expect(schema.parameters[1].options).toEqual([
    { value: 'indigo', title: 'Indigo' },
    { value: 'forest', title: 'Forest' },
    { value: 'sunset', title: 'Sunset' },
  ])
  const agendaSchema = await stat(join(out, 'widgets-assets/NitroWidgetSchemas/agenda.json')).then(() => true, () => false)
  expect(agendaSchema).toBe(false)
}, 180_000)

test('only the parameterized provider declares android:configure', async () => {
  await prepareOnce()
  const week = await readFile(join(out, 'widgets-res/xml/nitro_widget_week.xml'), 'utf8')
  const agenda = await readFile(join(out, 'widgets-res/xml/nitro_widget_agenda.xml'), 'utf8')
  expect(week).toContain('android:configure="com.margelo.nitro.widgets.NitroWidgetConfigActivity"')
  expect(week).toContain('android:widgetFeatures="reconfigurable|configuration_optional"')
  expect(week.trimEnd().endsWith('/>')).toBe(true)
  expect(agenda).not.toContain('android:configure')
}, 180_000)

test('manifest gets exactly one config activity and is stable on re-run', async () => {
  await prepareOnce()
  const first = await readFile(manifestPath, 'utf8')
  console.log('manifest after first run:\n' + first)
  expect(first.match(/NitroWidgetConfigActivity/g)?.length ?? 0).toBe(1)
  expect(first).toContain('android.appwidget.action.APPWIDGET_CONFIGURE')
  const config = await readAppConfig(root)
  const files = await findWidgetFiles(root, config.widgets)
  const declarations = await readWidgetDeclarations(files)
  const run: (...args: unknown[]) => Promise<void> = prepareAndroidWidgets as never
  await run(root, config, declarations, files)
  const second = await readFile(manifestPath, 'utf8')
  expect(second).toBe(first)
}, 180_000)

test('headless widget bundle is generated and registers Android widgets', async () => {
  await prepareOnce()
  const entry = await readFile(join(out, 'widgets.entry.ts'), 'utf8')
  console.log('entry:\n' + entry)
  expect(entry).toContain('Widgets.register([widget0, widget1], { scheme: "nitrowidgets" })')
  const bundlePath = join(out, 'widgets-assets/NitroWidgetBundle/widgets.js')
  const code = await readFile(bundlePath, 'utf8')
  console.log('bundle bytes:', code.length)
  expect(code.length).toBeGreaterThan(1000)
  expect(code).toContain("'agenda'".replace(/'/g, '"'))
  expect(code).toContain('"week"')
  expect(code).toContain('setOnUpdateRequest')
  expect(code).toContain('setWidgetTimelines')
  expect(/^\s*import\s/m.test(code)).toBe(false)
}, 180_000)
