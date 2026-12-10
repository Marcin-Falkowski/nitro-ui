import { afterAll, describe, expect, test } from 'bun:test'
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { readAppConfig } from '../src/appConfig'
import { addWidgetExtension, infoPlistFiles, nativeTargetNames, prepareAppGroup } from '../src/iosWidgetsProject'

const repo = resolve(import.meta.dir, '../../..')
const examplePbx = join(repo, 'apps/widgets-example/ios/NitroUI.xcodeproj/project.pbxproj')
const exampleWidgetPlist = join(repo, 'apps/widgets-example/ios/NitroUIWidgets/Info.plist')
const exampleAppPlist = join(repo, 'apps/widgets-example/ios/NitroUI/Info.plist')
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

describe('prepareAppGroup', () => {
  test('infoPlistFiles over-matches GENERATE_INFOPLIST_FILE', async () => {
    const project = await readFile(examplePbx, 'utf8')
    const files = infoPlistFiles(project)
    console.log('infoPlistFiles(example):', JSON.stringify(files))
    console.log('GENERATE_INFOPLIST_FILE occurrences:', project.split('GENERATE_INFOPLIST_FILE').length - 1)
    expect(files).toContain('YES')
  })

  test('entitlements, xcconfig lines, one Info.plist key per plist, idempotent', async () => {
    const parent = await mkdtemp(join(tmpdir(), 'nitro-group-'))
    cleanup.push(parent)
    const root = await makeFixture(parent)
    await addWidgetExtension(root)
    const config = await readAppConfig(root)
    const project = await readFile(join(root, 'ios/NitroUI.xcodeproj/project.pbxproj'), 'utf8')
    expect(nativeTargetNames(project)).toEqual(['NitroUI', 'NitroUIWidgets'])
    const first = await prepareAppGroup(root, config)
    const second = await prepareAppGroup(root, config)
    const expected = [`NITRO_APP_GROUP = ${group}`, 'CODE_SIGN_ENTITLEMENTS = $(NITRO_PROJECT_ROOT)/.nitro/ios/$(TARGET_NAME).entitlements']
    expect(first).toEqual(expected)
    expect(second).toEqual(expected)
    for (const target of ['NitroUI', 'NitroUIWidgets']) {
      const ent = await readFile(join(root, `.nitro/ios/${target}.entitlements`), 'utf8')
      expect(ent).toContain(`<string>${group}</string>`)
      expect(ent).toContain('com.apple.security.application-groups')
    }
    expect(await Bun.file(join(root, 'ios/YES')).exists()).toBe(false)
    for (const file of infoPlistFiles(project)) {
      const path = join(root, 'ios', file)
      if (!(await Bun.file(path).exists())) { console.log(`skip missing ${file}`); continue }
      const plist = await readFile(path, 'utf8')
      const count = plist.split('<key>NitroUIAppGroup</key>').length - 1
      console.log(`${file}: NitroUIAppGroup count=${count}`)
      expect(count).toBe(1)
      expect(plist.trimEnd().endsWith('</plist>')).toBe(true)
    }
    const widgetPlist = await readFile(join(root, 'ios/NitroUIWidgets/Info.plist'), 'utf8')
    const widgetSame = widgetPlist === await readFile(exampleWidgetPlist, 'utf8')
    const appPlist = await readFile(join(root, 'ios/NitroUI/Info.plist'), 'utf8')
    const appSame = appPlist === await readFile(exampleAppPlist, 'utf8')
    console.log(`widget plist equals example: ${widgetSame}; app plist equals example: ${appSame}`)
    expect(widgetSame).toBe(true)
  })
})
