import { expect, test } from 'bun:test'
import { cp, mkdtemp, readFile, writeFile, mkdir, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { addWidgetExtension, infoPlistFiles, nativeTargetNames, prepareAppGroup } from '../src/iosWidgetsProject'
import { readAppConfig } from '../src/appConfig'

const repo = resolve(import.meta.dir, '../../..')
const evidence = process.env.EVIDENCE_DIR ?? tmpdir()
const template = join(repo, 'packages/nitro-ui-cli/ios')
const examplePbx = join(repo, 'apps/widgets-example/ios/NitroUI.xcodeproj/project.pbxproj')

function appBundleId(p: string): string {
  for (const m of p.matchAll(/PRODUCT_BUNDLE_IDENTIFIER = ("?)([^";\n]+)\1;/g)) {
    if (!m[2]!.endsWith('.widgets')) return m[2]!
  }
  throw new Error('no bundle id')
}

async function makeApp(gitRepo: boolean): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), 'nitro-add-widgets-'))
  await cp(template, join(root, 'ios'), { recursive: true })
  await writeFile(join(root, 'app.json'), JSON.stringify({ name: 'App', ios: { appGroup: 'group.com.example.app' } }))
  if (gitRepo) {
    const r = Bun.spawnSync(['git', 'init', '-q'], { cwd: root })
    expect(r.exitCode).toBe(0)
  }
  return root
}

const pbx = (root: string) => join(root, 'ios/NitroUI.xcodeproj/project.pbxproj')

async function compareToExample(root: string, label: string) {
  const before = await readFile(join(template, 'NitroUI.xcodeproj/project.pbxproj'), 'utf8')
  const result = await readFile(pbx(root), 'utf8')
  const example = await readFile(examplePbx, 'utf8')
  const tId = appBundleId(before)
  const eId = appBundleId(example)
  const normalized = result.replaceAll(tId, eId)
  const out = join(evidence, `${label}-normalized.pbxproj`)
  await writeFile(out, normalized)
  const d = Bun.spawnSync(['git', 'diff', '--no-index', '--', examplePbx, out])
  await writeFile(join(evidence, `${label}-vs-example.diff`), d.stdout)
  const changed = d.stdout.toString().split('\n').filter((l) => /^[+-][^+-]/.test(l)).length
  console.log(`[${label}] templateId=${tId} exampleId=${eId} targets=${JSON.stringify(nativeTargetNames(result))} plists=${JSON.stringify(infoPlistFiles(result))} diffLinesVsExample=${changed}`)
  return { result, normalized, example }
}

test('add-widgets in a plain directory reproduces the example project', async () => {
  const root = await makeApp(false)
  await addWidgetExtension(root)
  const { result, normalized, example } = await compareToExample(root, 'plain')
  expect(nativeTargetNames(result)).toEqual(['NitroUI', 'NitroUIWidgets'])
  expect((await stat(join(root, 'ios/NitroUIWidgets/Widgets.swift'))).isFile()).toBe(true)
  expect(normalized).toBe(example)
})

test('add-widgets when the app root is a git repo (git apply runs from ios/ subdirectory)', async () => {
  const root = await makeApp(true)
  const before = await readFile(pbx(root), 'utf8')
  await addWidgetExtension(root)
  const after = await readFile(pbx(root), 'utf8')
  console.log(`[git-repo] pbxproj changed=${before !== after} targets=${JSON.stringify(nativeTargetNames(after))}`)
  expect(after).not.toBe(before)
  expect(nativeTargetNames(after)).toEqual(['NitroUI', 'NitroUIWidgets'])
  await compareToExample(root, 'gitrepo')
})

test('add-widgets is a no-op the second time', async () => {
  const root = await makeApp(false)
  await addWidgetExtension(root)
  const once = await readFile(pbx(root), 'utf8')
  await addWidgetExtension(root)
  expect(await readFile(pbx(root), 'utf8')).toBe(once)
})

test('add-widgets on a drifted project fails and leaves it untouched', async () => {
  const root = await makeApp(false)
  const original = await readFile(pbx(root), 'utf8')
  const drifted = original.replace('/* End PBXFileReference section */', '\t\tDEADBEEF0000000000000001 = {isa = PBXFileReference; path = x; sourceTree = "<group>"; };\n/* End PBXFileReference section */')
  expect(drifted).not.toBe(original)
  await writeFile(pbx(root), drifted)
  let message = ''
  try { await addWidgetExtension(root) } catch (e) { message = String(e) }
  console.log(`[drift] error=${JSON.stringify(message.slice(0, 200))}`)
  expect(message).toContain('differs from the starter template')
  expect(await readFile(pbx(root), 'utf8')).toBe(drifted)
})

test('prepareAppGroup writes entitlements per target and adds the Info.plist key once', async () => {
  const root = await makeApp(false)
  await addWidgetExtension(root)
  const config = await readAppConfig(root)
  const settings = await prepareAppGroup(root, config)
  await prepareAppGroup(root, config)
  console.log(`[prepare] settings=${JSON.stringify(settings)}`)
  expect(settings).toContain('NITRO_APP_GROUP = group.com.example.app')
  for (const target of ['NitroUI', 'NitroUIWidgets']) {
    const ent = await readFile(join(root, '.nitro/ios', `${target}.entitlements`), 'utf8')
    expect(ent).toContain('<string>group.com.example.app</string>')
  }
  for (const plist of ['ios/NitroUI/Info.plist', 'ios/NitroUIWidgets/Info.plist']) {
    const text = await readFile(join(root, plist), 'utf8')
    const count = text.split('<key>NitroUIAppGroup</key>').length - 1
    console.log(`[prepare] ${plist} NitroUIAppGroup count=${count}`)
    expect(count).toBe(1)
    expect(text).toContain('<string>$(NITRO_APP_GROUP)</string>')
  }
})
