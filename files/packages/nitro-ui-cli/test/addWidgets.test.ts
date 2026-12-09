import { describe, expect, test } from 'bun:test'
import { cp, mkdir, mkdtemp, readFile, writeFile, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { addWidgetExtension, infoPlistFiles, nativeTargetNames, prepareAppGroup } from '../src/iosWidgetsProject'
import { appConfigSchema } from '../src/appConfig'

const repo = resolve(import.meta.dir, '../../..')
const template = join(repo, 'packages/nitro-ui-cli/ios')
const exampleProject = join(repo, 'apps/widgets-example/ios/NitroUI.xcodeproj/project.pbxproj')
const evidence = process.env.EVIDENCE_DIR ?? tmpdir()
const group = 'group.com.margelo.nitroui.widgetsexample'

async function exampleBundleId(): Promise<string> {
  const text = await readFile(exampleProject, 'utf8')
  for (const m of text.matchAll(/PRODUCT_BUNDLE_IDENTIFIER = ("?)([^";\n]+)\1;/g)) {
    if (!m[2]!.endsWith('.widgets')) return m[2]!
  }
  throw new Error('no bundle id in example')
}

async function makeApp(root: string): Promise<void> {
  await mkdir(root, { recursive: true })
  await cp(template, join(root, 'ios'), { recursive: true })
  const path = join(root, 'ios/NitroUI.xcodeproj/project.pbxproj')
  const id = await exampleBundleId()
  await writeFile(path, (await readFile(path, 'utf8')).replaceAll('__BUNDLE_IDENTIFIER__', id))
  await writeFile(join(root, 'app.json'), JSON.stringify({ name: 'WidgetsExample', ios: { appGroup: group } }))
}

function git(args: string[], cwd: string) {
  const r = Bun.spawnSync(['git', ...args], { cwd, stderr: 'pipe', stdout: 'pipe' })
  if (r.exitCode !== 0) throw new Error(`git ${args.join(' ')} failed: ${r.stderr.toString()}`)
}

async function compareToExample(root: string, label: string): Promise<void> {
  const produced = join(root, 'ios/NitroUI.xcodeproj/project.pbxproj')
  const d = Bun.spawnSync(['diff', '-u', exampleProject, produced], { stdout: 'pipe' })
  const out = d.stdout.toString()
  await writeFile(join(evidence, `diff-${label}.txt`), out)
  if (out.length > 0) console.log(`[${label}] diff vs example (first 40 lines):\n` + out.split('\n').slice(0, 40).join('\n'))
  expect(await readFile(produced, 'utf8')).toBe(await readFile(exampleProject, 'utf8'))
}

describe('add-widgets', () => {
  test('fresh template outside git reproduces example project', async () => {
    const root = await mkdtemp(join(tmpdir(), 'nw-plain-'))
    await makeApp(root)
    await addWidgetExtension(root)
    await compareToExample(root, 'plain')
    expect((await readdir(join(root, 'ios/NitroUIWidgets'))).sort()).toEqual(['Info.plist', 'Widgets.swift'])
    // idempotent
    await addWidgetExtension(root)
    await compareToExample(root, 'plain-second')
  })

  test('app root is a git repo', async () => {
    const root = await mkdtemp(join(tmpdir(), 'nw-gitroot-'))
    await makeApp(root)
    git(['init', '-q'], root)
    await addWidgetExtension(root)
    await compareToExample(root, 'gitroot')
  })

  test('app is a subdirectory of a git monorepo', async () => {
    const top = await mkdtemp(join(tmpdir(), 'nw-mono-'))
    git(['init', '-q'], top)
    const root = join(top, 'apps/my')
    await makeApp(root)
    await addWidgetExtension(root)
    await compareToExample(root, 'monorepo')
  })

  test('drifted project fails with guidance', async () => {
    const root = await mkdtemp(join(tmpdir(), 'nw-drift-'))
    await makeApp(root)
    const path = join(root, 'ios/NitroUI.xcodeproj/project.pbxproj')
    const text = await readFile(path, 'utf8')
    await writeFile(path, text.replace('\t\t\t\tB85AA9E8305B1D50002C8DF6 /* NitroUI.app */,\n\t\t\t);\n\t\t\tname = Products;', '\t\t\t\tB85AA9E8305B1D50002C8DF6 /* NitroUI.app */,\n\t\t\t\tDEADBEEF /* Other.app */,\n\t\t\t);\n\t\t\tname = Products;'))
    await expect(addWidgetExtension(root)).rejects.toThrow(/differs from the starter template/)
    expect(await readFile(path, 'utf8')).not.toContain('NitroUIWidgets')
  })
})

describe('prepareAppGroup', () => {
  test('target names and plists of the example', async () => {
    const text = await readFile(exampleProject, 'utf8')
    expect(nativeTargetNames(text)).toEqual(['NitroUI', 'NitroUIWidgets'])
    expect(infoPlistFiles(text)).toEqual(['NitroUI/Info.plist', 'NitroUIWidgets/Info.plist'])
  })

  test('writes entitlements, settings and Info.plist keys once', async () => {
    const root = await mkdtemp(join(tmpdir(), 'nw-prep-'))
    await makeApp(root)
    await addWidgetExtension(root)
    const config = appConfigSchema.parse(JSON.parse(await readFile(join(root, 'app.json'), 'utf8')))
    const settings = await prepareAppGroup(root, config)
    expect(settings).toEqual([`NITRO_APP_GROUP = ${group}`, 'CODE_SIGN_ENTITLEMENTS = $(NITRO_PROJECT_ROOT)/.nitro/ios/$(TARGET_NAME).entitlements'])
    expect((await readdir(join(root, '.nitro/ios'))).sort()).toEqual(['NitroUI.entitlements', 'NitroUIWidgets.entitlements'])
    const ent = await readFile(join(root, '.nitro/ios/NitroUIWidgets.entitlements'), 'utf8')
    expect(ent).toContain(`<string>${group}</string>`)
    await prepareAppGroup(root, config)
    for (const p of ['NitroUI/Info.plist', 'NitroUIWidgets/Info.plist']) {
      const plist = await readFile(join(root, 'ios', p), 'utf8')
      expect(plist.split('<key>NitroUIAppGroup</key>').length - 1).toBe(1)
      expect(plist).toContain('<string>$(NITRO_APP_GROUP)</string>\n</dict>\n</plist>')
    }
    expect(await readFile(join(root, 'ios/NitroUIWidgets/Info.plist'), 'utf8')).toBe(await readFile(join(repo, 'apps/widgets-example/ios/NitroUIWidgets/Info.plist'), 'utf8'))
  })

  test('no appGroup returns no settings', async () => {
    const config = appConfigSchema.parse({ name: 'X' })
    expect(await prepareAppGroup('/nonexistent', config)).toEqual([])
  })

  test('rejects bad appGroup', () => {
    expect(() => appConfigSchema.parse({ name: 'X', ios: { appGroup: 'com.example.app' } })).toThrow()
    expect(() => appConfigSchema.parse({ name: 'X', ios: { appGroup: 'group.example' } })).toThrow()
  })
})
