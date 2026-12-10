import { afterAll, beforeAll, expect, test } from 'bun:test'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { appConfigSchema } from '../src/appConfig'
import { prepareAndroidWidgets } from '../src/androidWidgets'
import { findControlFiles, readControlDeclarations, type ControlDeclaration } from '../src/widgets'

const repoRoot = resolve(import.meta.dir, '../../..')
let root = ''

const manifestSource = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
  <uses-permission android:name="android.permission.INTERNET" />
  <application android:label="Fixture">
    <activity android:name=".MainActivity" android:exported="true" />
  </application>
</manifest>
`

const controlSource = `import { defineControl } from 'nitro-ui-widgets'

export default defineControl({
  kind: 'focus-mode',
  displayName: { en: 'Focus', de: 'Fokus' },
  type: 'toggle',
  icon: 'moon',
  state() {
    return { isOn: false }
  },
  perform(isOn) {
    console.log('perform', isOn)
  },
})
`

const toggle: ControlDeclaration = { kind: 'focus-mode', displayName: { en: 'Focus', de: 'Fokus' }, type: 'toggle', icon: 'moon' }
const button: ControlDeclaration = { kind: 'flashlight', displayName: 'Flashlight', type: 'button', icon: 'bolt' }

function config() {
  return appConfigSchema.parse({ name: 'Fixture', scheme: 'fixapp' })
}
function manifestPath() {
  return join(root, 'android/app/src/main/AndroidManifest.xml')
}
function count(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1
}

beforeAll(async () => {
  root = await mkdtemp(join(repoRoot, 'apps/example/.qs-fixture-'))
  await mkdir(join(root, 'android/app/src/main'), { recursive: true })
  await mkdir(join(root, 'widgets'), { recursive: true })
  await writeFile(join(root, 'widgets/focus.control.ts'), controlSource)
})

afterAll(async () => {
  if (root !== '') await rm(root, { recursive: true, force: true })
})

test('reads control declarations from *.control.ts', async () => {
  const files = await findControlFiles(root, 'widgets')
  expect(files.length).toBe(1)
  const controls = await readControlDeclarations(files, [])
  expect(controls[0]).toMatchObject({ kind: 'focus-mode', type: 'toggle', icon: 'moon' })
})

test('generates tile services, labels, manifest services and permissions; idempotent and removable', async () => {
  await writeFile(manifestPath(), manifestSource)
  await prepareAndroidWidgets(root, config(), [], [], [toggle, button], [], true)
  const first = await readFile(manifestPath(), 'utf8')
  await prepareAndroidWidgets(root, config(), [], [], [toggle, button], [], true)
  const manifest = await readFile(manifestPath(), 'utf8')
  console.log('--- manifest after two runs ---\n' + manifest)
  expect(manifest).toBe(first)
  const kotlin = await readFile(join(root, '.nitro/android/kotlin/NitroUIWidgetReceivers.kt'), 'utf8')
  console.log('--- kotlin ---\n' + kotlin)
  expect(kotlin).toContain('class FocusModeTileService : com.margelo.nitro.widgets.NitroTileService("focus-mode", true)')
  expect(kotlin).toContain('class FlashlightTileService : com.margelo.nitro.widgets.NitroTileService("flashlight", false)')
  expect(kotlin).toContain('package com.margelo.nitroui.widgets')
  expect(count(manifest, 'android:permission="android.permission.BIND_QUICK_SETTINGS_TILE"')).toBe(2)
  expect(count(manifest, 'android.service.quicksettings.action.QS_TILE')).toBe(2)
  expect(count(manifest, 'android.permission.POST_NOTIFICATIONS"')).toBe(1)
  expect(count(manifest, 'android.permission.POST_PROMOTED_NOTIFICATIONS"')).toBe(1)
  expect(manifest.indexOf('POST_NOTIFICATIONS')).toBeLessThan(manifest.indexOf('<application'))
  expect(manifest.indexOf('FocusModeTileService')).toBeGreaterThan(manifest.indexOf('<application'))
  expect(manifest.indexOf('FocusModeTileService')).toBeLessThan(manifest.indexOf('</application>'))
  expect(manifest).toContain('android:name="com.margelo.nitroui.widgets.FocusModeTileService"')
  expect(manifest).toContain('android:label="@string/nitro_control_focus_mode_label"')
  const values = await readFile(join(root, '.nitro/android/widgets-res/values/nitro_widgets.xml'), 'utf8')
  expect(values).toContain('<string name="nitro_control_focus_mode_label">Focus</string>')
  expect(values).toContain('<string name="nitro_control_flashlight_label">Flashlight</string>')
  const de = await readFile(join(root, '.nitro/android/widgets-res/values-de/nitro_widgets.xml'), 'utf8')
  expect(de).toContain('<string name="nitro_control_focus_mode_label">Fokus</string>')
  await prepareAndroidWidgets(root, config(), [], [], [], [], false)
  const cleaned = await readFile(manifestPath(), 'utf8')
  expect(cleaned).toBe(manifestSource)
})

test('activities alone add notification permissions', async () => {
  await writeFile(manifestPath(), manifestSource)
  await prepareAndroidWidgets(root, config(), [], [], [], [], true)
  const manifest = await readFile(manifestPath(), 'utf8')
  console.log('--- manifest activities only ---\n' + manifest)
  expect(count(manifest, 'android.permission.POST_NOTIFICATIONS"')).toBe(1)
  expect(manifest.indexOf('POST_NOTIFICATIONS')).toBeLessThan(manifest.indexOf('<application'))
})

test('headless bundle registers controls when the app has only controls', async () => {
  await writeFile(manifestPath(), manifestSource)
  const files = await findControlFiles(root, 'widgets')
  const controls = await readControlDeclarations(files, [])
  await prepareAndroidWidgets(root, config(), [], [], controls, files, false)
  const entry = await readFile(join(root, '.nitro/android/widgets.entry.ts'), 'utf8')
  console.log('--- entry ---\n' + entry)
  expect(entry).toContain('Widgets.register([], { scheme: "fixapp", controls: [control0] })')
  const js = await readFile(join(root, '.nitro/android/widgets-assets/NitroWidgetBundle/widgets.js'), 'utf8')
  console.log('bundle bytes', js.length)
  expect(js).toContain('focus-mode')
  expect(js).toContain('setOnControlPerform')
}, 180000)
