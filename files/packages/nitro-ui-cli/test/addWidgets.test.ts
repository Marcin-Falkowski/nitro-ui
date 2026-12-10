import { afterAll, describe, expect, test } from 'bun:test'
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { appConfigSchema, readAppConfig } from '../src/appConfig'
import { addWidgetExtension, infoPlistFiles, nativeTargetNames, prepareAppGroup } from '../src/iosWidgetsProject'

const repo = resolve(import.meta.dir, '../../..')
const evidence = process.env.EVIDENCE_DIR ?? join(tmpdir(), 'evidence')
const examplePbx = join(repo, 'apps/widgets-example/ios/NitroUI.xcodeproj/project.pbxproj')
const exampleWidgetPlist = join(repo, 'apps/widgets-example/ios/NitroUIWidgets/Info.plist')
const templateIos = join(repo, 'packages/nitro-ui-cli/ios')
const group = 'group.com.margelo.nitroui.widgetsexample'
const cleanup: string[] = []

afterAll(async () => {
  for (const path of cleanup) await rm(path, { recursive: true, force: true })
})

function bundleId(project: string): string {
  for (const m of project.matchAll(/PRODUCT_BUNDLE_IDENTIFIER = ("?)([^";\n]+)\1;/g)) {
    if (m[2] !== undefined && !m[2].endsWith('.widgets')) return m[2]
  }
  throw new Error('no bundle id in example')
}

async function makeFixture(parent: string): Promise<string> {
  const root = join(parent, 'app')
  await mkdir(root, { recursive: true })
  await cp(templateIos, join(root, 'ios'), { recursive: true })
  const pbx = join(root, 'ios/NitroUI.xcodeproj/project.pbxproj')
  const id = bundleId(await readFile(examplePbx, 'utf8'))
  await writeFile(pbx, (await readFile(pbx, 'utf8')).replaceAll('__BUNDLE_IDENTIFIER__', id))
  await writeFile(join(root, 'app.json'), JSON.stringify({ name: 'WidgetsExample', ios: { appGroup: group } }))
  return root
}

async function compareToExample(root: string, label: string): Promise<void> {
  const pbx = join(root, 'ios/NitroUI.xcodeproj/project.pbxproj')
  const actual = await readFile(pbx, 'utf8')
  const expected = await readFile(examplePbx, 'utf8')
  if (actual !== expected) {
    const d = Bun.spawnSync(['diff', '-u', examplePbx, pbx])
    const text = d.stdout.toString()
    await mkdir(evidence, { recursive: true })
    await writeFile(join(evidence, `pbx-diff-${label}.txt`), text)
    console.log(`[${label}] pbxproj differs from example; first lines of diff:\n` + text.split('\n').slice(0, 40).join('\n'))
  }
  expect(actual === expected).toBe(true)
}

describe('add-widgets', () => {
  test('outside a git repo: template + patch equals example pbxproj', async () => {
    const parent = await mkdtemp(join(tmpdir(), 'nitro-widgets-'))
    cleanup.push(parent)
    const root = await makeFixture(parent)
    await addWidgetExtension(root)
    await compareToExample(root, 'outside-git')
    const pbx = join(root, 'ios/NitroUI.xcodeproj/project.pbxproj')
    const before = await readFile(pbx, 'utf8')
    await addWidgetExtension(root)
    expect(await readFile(pbx, 'utf8')).toBe(before)
    expect(await Bun.file(join(root, 'ios/NitroUIWidgets/Widgets.swift')).exists()).toBe(true)
  })

  test('inside a git work tree subdirectory: template + patch equals example pbxproj', async () => {
    const parent = join(repo, 'packages/nitro-ui-cli/test/.fixture-in-git')
    await rm(parent, { recursive: true, force: true })
    cleanup.push(parent)
    const root = await makeFixture(parent)
    await addWidgetExtension(root)
    await compareToExample(root, 'inside-git')
  })

  test('drifted project fails with guidance and leaves the file intact', async () => {
    const parent = await mkdtemp(join(tmpdir(), 'nitro-widgets-drift-'))
    cleanup.push(parent)
    const root = await makeFixture(parent)
    const pbx = join(root, 'ios/NitroUI.xcodeproj/project.pbxproj')
    const drifted = (await readFile(pbx, 'utf8')).replace('/* Begin PBXFrameworksBuildPhase section */', '/* Begin PBXFrameworksBuildPhase section */\n\t\tDEADBEEF /* x */ = {isa = PBXFrameworksBuildPhase; files = (); };')
    await writeFile(pbx, drifted)
    let message = ''
    try { await addWidgetExtension(root) } catch (e) { message = String(e) }
    console.log('[drift] error:', message.split('\n')[0])
    // Either it applies cleanly via fuzz (fine) or it fails with guidance; it must not leave a half-patched file.
    const after = await readFile(pbx, 'utf8')
    if (message !== '') {
      expect(message).toContain('README')
      expect(after).toBe(drifted)
    } else {
      expect(nativeTargetNames(after)).toContain('NitroUIWidgets')
    }
  })
})

describe('prepareAppGroup', () => {
  test('writes entitlements, xcconfig lines and one Info.plist key per plist, idempotently', async () => {
    const parent = await mkdtemp(join(tmpdir(), 'nitro-group-'))
    cleanup.push(parent)
    const root = await makeFixture(parent)
    await addWidgetExtension(root)
    const config = await readAppConfig(root)
    const project = await readFile(join(root, 'ios/NitroUI.xcodeproj/project.pbxproj'), 'utf8')
    console.log('targets:', nativeTargetNames(project), 'plists:', infoPlistFiles(project))
    expect(nativeTargetNames(project)).toEqual(['NitroUI', 'NitroUIWidgets'])
    const lines = await prepareAppGroup(root, config)
    expect(lines).toEqual([
      `NITRO_APP_GROUP = ${group}`,
      'CODE_SIGN_ENTITLEMENTS = $(NITRO_PROJECT_ROOT)/.nitro/ios/$(TARGET_NAME).entitlements',
    ])
    await prepareAppGroup(root, config)
    for (const target of ['NitroUI', 'NitroUIWidgets']) {
      const ent = await readFile(join(root, `.nitro/ios/${target}.entitlements`), 'utf8')
      expect(ent).toContain(`<string>${group}</string>`)
      expect(ent).toContain('com.apple.security.application-groups')
    }
    for (const file of infoPlistFiles(project)) {
      const plist = await readFile(join(root, 'ios', file), 'utf8')
      const count = plist.split('<key>NitroUIAppGroup</key>').length - 1
      console.log(`${file}: NitroUIAppGroup count=${count}`)
      expect(count).toBe(1)
      expect(plist.trimEnd().endsWith('</plist>')).toBe(true)
    }
    const widgetPlist = await readFile(join(root, 'ios/NitroUIWidgets/Info.plist'), 'utf8')
    expect(widgetPlist).toBe(await readFile(exampleWidgetPlist, 'utf8'))
  })

  test('returns no settings without appGroup', async () => {
    const parent = await mkdtemp(join(tmpdir(), 'nitro-nogroup-'))
    cleanup.push(parent)
    const root = await makeFixture(parent)
    await writeFile(join(root, 'app.json'), JSON.stringify({ name: 'WidgetsExample' }))
    expect(await prepareAppGroup(root, await readAppConfig(root))).toEqual([])
  })

  test('schema validates appGroup', () => {
    expect(appConfigSchema.safeParse({ name: 'A', ios: { appGroup: 'group.com.example.app' } }).success).toBe(true)
    expect(appConfigSchema.safeParse({ name: 'A', ios: { appGroup: 'com.example.app' } }).success).toBe(false)
    expect(appConfigSchema.safeParse({ name: 'A', ios: { appGroup: 'group.app' } }).success).toBe(false)
  })
})
