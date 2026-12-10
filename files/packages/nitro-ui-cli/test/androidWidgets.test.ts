import { expect, test } from 'bun:test'
import { existsSync, readdirSync, statSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { prepareAndroidWidgets } from '../src/androidWidgets'
import { readAppConfig } from '../src/appConfig'
import { findWidgetFiles, readWidgetDeclarations } from '../src/widgets'

const root = resolve(import.meta.dir, '../../../apps/widgets-example')
const evidence = process.env.EVIDENCE_DIR ?? '/tmp/evidence'

function listTree(dir: string, prefix = ''): string[] {
  if (!existsSync(dir)) return []
  const out: string[] = []
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) out.push(...listTree(p, `${prefix}${name}/`))
    else out.push(`${prefix}${name}`)
  }
  return out
}

test('prepareAndroidWidgets generates config schema, provider attrs, manifest activity and headless bundle', async () => {
  await mkdir(evidence, { recursive: true })
  const config = await readAppConfig(root)
  const files = await findWidgetFiles(root, config.widgets)
  const declarations = await readWidgetDeclarations(files)
  console.log('widget files:', files.map((f) => f.slice(root.length)))
  console.log('kinds:', declarations.map((d) => d.kind))

  let bundleError: unknown
  try {
    await prepareAndroidWidgets(root, config, declarations, files)
  } catch (error) {
    bundleError = error
    console.log('PREPARE THREW:', String(error).slice(0, 2000))
  }
  const out = join(root, '.nitro/android')
  const tree = listTree(out)
  console.log('generated files:', tree)
  await writeFile(join(evidence, 'generated-tree.txt'), tree.join('\n'))
  expect(bundleError).toBeUndefined()

  const schemaPath = join(out, 'widgets-assets/NitroWidgetSchemas/week.json')
  expect(existsSync(schemaPath)).toBe(true)
  const schema = JSON.parse(await readFile(schemaPath, 'utf8'))
  console.log('week schema:', JSON.stringify(schema))
  expect(schema.kind).toBe('week')
  expect(schema.displayName).toBe('Focus week')
  expect(schema.parameters.map((p: { name: string }) => p.name)).toEqual(['goal', 'theme'])
  expect(schema.parameters[0]).toMatchObject({ type: 'number', default: 25, title: 'Weekly goal (hours)' })
  expect(schema.parameters[1].options).toEqual([
    { value: 'indigo', title: 'Indigo' },
    { value: 'forest', title: 'Forest' },
    { value: 'sunset', title: 'Sunset' },
  ])
  expect(existsSync(join(out, 'widgets-assets/NitroWidgetSchemas/agenda.json'))).toBe(false)

  const weekXml = await readFile(join(out, 'widgets-res/xml/nitro_widget_week.xml'), 'utf8')
  const agendaXml = await readFile(join(out, 'widgets-res/xml/nitro_widget_agenda.xml'), 'utf8')
  console.log('week.xml:\n' + weekXml)
  expect(weekXml).toContain('android:configure="com.margelo.nitro.widgets.NitroWidgetConfigActivity"')
  expect(weekXml).toContain('android:widgetFeatures="reconfigurable|configuration_optional"')
  expect(weekXml.trim().endsWith('/>')).toBe(true)
  expect(agendaXml).not.toContain('android:configure')

  const manifest = await readFile(join(root, 'android/app/src/main/AndroidManifest.xml'), 'utf8')
  await writeFile(join(evidence, 'AndroidManifest.xml'), manifest)
  const activityCount = manifest.split('NitroWidgetConfigActivity').length - 1
  expect(activityCount).toBe(1)
  expect(manifest).toContain('android.appwidget.action.APPWIDGET_CONFIGURE')

  const entry = await readFile(join(out, 'widgets.entry.ts'), 'utf8')
  console.log('entry:\n' + entry)
  await writeFile(join(evidence, 'widgets.entry.ts'), entry)
  expect(entry).toContain('{ scheme: "nitrowidgets" }')

  const bundlePath = join(out, 'widgets-assets/NitroWidgetBundle/widgets.js')
  expect(existsSync(bundlePath)).toBe(true)
  const bundle = await readFile(bundlePath, 'utf8')
  await writeFile(join(evidence, 'widgets.js'), bundle)
  console.log('bundle bytes:', bundle.length)
  expect(bundle).toContain('"week"')
  expect(bundle).toContain('"agenda"')
  console.log('bundle has import.meta:', bundle.includes('import.meta'), 'has require(:', /\brequire\(/.test(bundle))
  const widgetAssets = listTree(join(out, 'widget-assets'))
  console.log('widget-assets (bundler androidAssetsDirectory, not in gradle srcDirs):', widgetAssets)

  // Idempotence: a second run must not duplicate the manifest activity.
  await prepareAndroidWidgets(root, config, declarations, files)
  const manifest2 = await readFile(join(root, 'android/app/src/main/AndroidManifest.xml'), 'utf8')
  expect(manifest2.split('NitroWidgetConfigActivity').length - 1).toBe(1)
}, 120_000)
