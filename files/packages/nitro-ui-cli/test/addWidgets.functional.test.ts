import { describe, expect, test } from 'bun:test'
import { mkdtemp, readFile, writeFile, mkdir, readdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { initializeIOS } from '../src/initializeIOS'
import { addWidgetExtension, prepareAppGroup, nativeTargetNames, infoPlistFiles } from '../src/iosWidgetsProject'
import { readAppConfig, appConfigSchema } from '../src/appConfig'

const repo = resolve(import.meta.dir, '../../..')
const exampleIos = join(repo, 'apps/widgets-example/ios')
const evidence = process.env.EVIDENCE_DIR ?? join(tmpdir(), 'evidence')
const exampleProjectPath = join(exampleIos, 'NitroUI.xcodeproj/project.pbxproj')

function bundleIdOf(project: string): string {
  for (const m of project.matchAll(/PRODUCT_BUNDLE_IDENTIFIER = ("?)([^";\n]+)\1;/g)) {
    const id = m[2]
    if (id !== undefined && !id.endsWith('.widgets')) return id
  }
  throw new Error('no bundle id in example')
}

async function freshApp(parent: string, appJson: object): Promise<string> {
  const root = join(parent, 'app')
  await mkdir(root, { recursive: true })
  await writeFile(join(root, 'app.json'), JSON.stringify(appJson))
  const example = await readFile(exampleProjectPath, 'utf8')
  await initializeIOS({ root, bundleIdentifier: bundleIdOf(example), displayName: 'Widgets Example' })
  return root
}

async function reportDiff(name: string, expected: string, actual: string): Promise<void> {
  await mkdir(evidence, { recursive: true })
  const a = join(evidence, `${name}.expected`)
  const b = join(evidence, `${name}.actual`)
  await writeFile(a, expected)
  await writeFile(b, actual)
  const out = Bun.spawnSync(['diff', '-u', a, b]).stdout.toString()
  await writeFile(join(evidence, `${name}.diff`), out)
  console.log(`DIFF ${name} (first 80 lines):\n` + out.split('\n').slice(0, 80).join('\n'))
}

async function addAndCompare(root: string, label: string): Promise<void> {
  await addWidgetExtension(root)
  const actual = await readFile(join(root, 'ios/NitroUI.xcodeproj/project.pbxproj'), 'utf8')
  const expected = await readFile(exampleProjectPath, 'utf8')
  if (actual !== expected) await reportDiff(label, expected, actual)
  console.log(`${label}: identical=${actual === expected} targets=${JSON.stringify(nativeTargetNames(actual))}`)
  expect(actual).toBe(expected)
  expect(existsSync(join(root, 'ios/NitroUIWidgets/Widgets.swift'))).toBe(true)
  expect(existsSync(join(root, 'ios/NitroUIWidgets/Info.plist'))).toBe(true)
}

describe('add-widgets', () => {
  test('fresh template outside git reproduces the example project', async () => {
    const parent = await mkdtemp(join(tmpdir(), 'aw-nogit-'))
    const root = await freshApp(parent, { name: 'Fresh' })
    await addAndCompare(root, 'nogit')
  })

  test('fresh template inside a git repo subdirectory reproduces the example project', async () => {
    const parent = await mkdtemp(join(tmpdir(), 'aw-git-'))
    expect(Bun.spawnSync(['git', 'init', '-q', parent]).exitCode).toBe(0)
    const root = await freshApp(parent, { name: 'Fresh' })
    await addAndCompare(root, 'gitsubdir')
  })

  test('second run is a no-op', async () => {
    const parent = await mkdtemp(join(tmpdir(), 'aw-twice-'))
    const root = await freshApp(parent, { name: 'Fresh' })
    await addWidgetExtension(root)
    const path = join(root, 'ios/NitroUI.xcodeproj/project.pbxproj')
    const first = await readFile(path, 'utf8')
    await addWidgetExtension(root)
    expect(await readFile(path, 'utf8')).toBe(first)
  })

  test('drifted project fails with guidance and is left unchanged', async () => {
    const parent = await mkdtemp(join(tmpdir(), 'aw-drift-'))
    const root = await freshApp(parent, { name: 'Fresh' })
    const path = join(root, 'ios/NitroUI.xcodeproj/project.pbxproj')
    const drifted = (await readFile(path, 'utf8')).replace('CreatedOnToolsVersion = 27.0;', 'CreatedOnToolsVersion = 26.0;')
    await writeFile(path, drifted)
    let message = ''
    try { await addWidgetExtension(root) } catch (e) { message = String(e) }
    console.log('drift error: ' + message.split('\n')[0])
    expect(message).toContain('differs from the starter template')
    expect(await readFile(path, 'utf8')).toBe(drifted)
    expect(existsSync(join(root, 'ios/NitroUIWidgets'))).toBe(false)
  })
})

describe('prepareAppGroup', () => {
  test('writes entitlements per target and adds Info.plist key once', async () => {
    const parent = await mkdtemp(join(tmpdir(), 'ag-'))
    const group = 'group.com.example.fresh'
    const root = await freshApp(parent, { name: 'Fresh', ios: { appGroup: group } })
    await addWidgetExtension(root)
    const config = await readAppConfig(root)
    const project = await readFile(join(root, 'ios/NitroUI.xcodeproj/project.pbxproj'), 'utf8')
    console.log('infoPlistFiles=' + JSON.stringify(infoPlistFiles(project)))
    const settings = await prepareAppGroup(root, config)
    await prepareAppGroup(root, config)
    expect(settings).toEqual([`NITRO_APP_GROUP = ${group}`, 'CODE_SIGN_ENTITLEMENTS = $(NITRO_PROJECT_ROOT)/.nitro/ios/$(TARGET_NAME).entitlements'])
    const files = (await readdir(join(root, '.nitro/ios'))).sort()
    console.log('entitlements=' + JSON.stringify(files))
    expect(files).toEqual(['NitroUI.entitlements', 'NitroUIWidgets.entitlements'])
    for (const f of files) expect(await readFile(join(root, '.nitro/ios', f), 'utf8')).toContain(`<string>${group}</string>`)
    for (const plist of ['ios/NitroUI/Info.plist', 'ios/NitroUIWidgets/Info.plist']) {
      const text = await readFile(join(root, plist), 'utf8')
      const count = text.split('<key>NitroUIAppGroup</key>').length - 1
      console.log(`${plist} NitroUIAppGroup count=${count}`)
      expect(count).toBe(1)
    }
    const widgetPlist = await readFile(join(root, 'ios/NitroUIWidgets/Info.plist'), 'utf8')
    const exampleWidgetPlist = await readFile(join(exampleIos, 'NitroUIWidgets/Info.plist'), 'utf8')
    if (widgetPlist !== exampleWidgetPlist) await reportDiff('widgetplist', exampleWidgetPlist, widgetPlist)
    expect(widgetPlist).toBe(exampleWidgetPlist)
    const appPlist = await readFile(join(root, 'ios/NitroUI/Info.plist'), 'utf8')
    const exampleAppPlist = await readFile(join(exampleIos, 'NitroUI/Info.plist'), 'utf8')
    if (appPlist !== exampleAppPlist) await reportDiff('appplist-info', exampleAppPlist, appPlist)
  })

  test('without appGroup returns no settings and writes nothing', async () => {
    const parent = await mkdtemp(join(tmpdir(), 'ag-none-'))
    const root = await freshApp(parent, { name: 'Fresh' })
    const config = await readAppConfig(root)
    expect(await prepareAppGroup(root, config)).toEqual([])
    expect(existsSync(join(root, '.nitro/ios'))).toBe(false)
  })

  test('schema validates appGroup', () => {
    expect(appConfigSchema.safeParse({ name: 'A', ios: { appGroup: 'group.com.example.app' } }).success).toBe(true)
    expect(appConfigSchema.safeParse({ name: 'A', ios: { appGroup: 'com.example.app' } }).success).toBe(false)
  })
})
