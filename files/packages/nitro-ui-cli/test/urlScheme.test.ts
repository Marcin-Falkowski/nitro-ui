import { expect, spyOn, test } from 'bun:test'
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { appConfigSchema } from '../src/appConfig'
import { prepareURLScheme } from '../src/iosWidgetsProject'

const repo = join(import.meta.dir, '../../..')

async function fixture(appPlist?: string) {
  const root = await mkdtemp(join(tmpdir(), 'urlscheme-'))
  await mkdir(join(root, 'ios/NitroUI.xcodeproj'), { recursive: true })
  await mkdir(join(root, 'ios/NitroUI'), { recursive: true })
  await mkdir(join(root, 'ios/NitroUIWidgets'), { recursive: true })
  await writeFile(join(root, 'ios/NitroUI.xcodeproj/project.pbxproj'), '\t\t\t\tINFOPLIST_FILE = NitroUI/Info.plist;\n\t\t\t\tINFOPLIST_FILE = "NitroUIWidgets/Info.plist";\n')
  const app = appPlist ?? (await readFile(join(repo, 'apps/widgets-example/ios/NitroUI/Info.plist'), 'utf8'))
  const ext = await readFile(join(repo, 'packages/nitro-ui-cli/ios-widgets/NitroUIWidgets/Info.plist'), 'utf8')
  await writeFile(join(root, 'ios/NitroUI/Info.plist'), app)
  await writeFile(join(root, 'ios/NitroUIWidgets/Info.plist'), ext)
  return { root, app, ext, appPath: join(root, 'ios/NitroUI/Info.plist'), extPath: join(root, 'ios/NitroUIWidgets/Info.plist') }
}

test('scheme validation', () => {
  expect(appConfigSchema.safeParse({ name: 'A', scheme: 'my-app' }).success).toBe(true)
  expect(appConfigSchema.safeParse({ name: 'A', scheme: 'MyApp' }).success).toBe(false)
})

test('adds URL types to the app plist only, idempotently, and removes them when scheme is dropped', async () => {
  const f = await fixture()
  const withScheme = appConfigSchema.parse({ name: 'A', scheme: 'nitrowidgets' })
  expect(await prepareURLScheme(f.root, withScheme)).toEqual(['NITRO_URL_SCHEME = nitrowidgets'])
  const once = await readFile(f.appPath, 'utf8')
  expect(once).toContain('<key>CFBundleURLTypes</key>')
  expect(once).toContain('<string>$(NITRO_URL_SCHEME)</string>')
  expect(once.trimEnd().endsWith('</dict>\n</plist>')).toBe(true)
  expect((once.match(/<dict>/g) ?? []).length).toBe((once.match(/<\/dict>/g) ?? []).length)
  expect(await readFile(f.extPath, 'utf8')).toBe(f.ext)
  await prepareURLScheme(f.root, withScheme)
  expect(await readFile(f.appPath, 'utf8')).toBe(once)
  const without = appConfigSchema.parse({ name: 'A' })
  expect(await prepareURLScheme(f.root, without)).toEqual([])
  expect(await readFile(f.appPath, 'utf8')).toBe(f.app)
  expect(await readFile(f.extPath, 'utf8')).toBe(f.ext)
})

test('warns and leaves a plist that already declares other URL types', async () => {
  const plist = '<?xml version="1.0" encoding="UTF-8"?>\n<plist version="1.0">\n<dict>\n\t<key>CFBundleURLTypes</key>\n\t<array>\n\t\t<dict>\n\t\t\t<key>CFBundleURLSchemes</key>\n\t\t\t<array>\n\t\t\t\t<string>legacy</string>\n\t\t\t</array>\n\t\t</dict>\n\t</array>\n</dict>\n</plist>\n'
  const f = await fixture(plist)
  const warn = spyOn(console, 'warn').mockImplementation(() => {})
  await prepareURLScheme(f.root, appConfigSchema.parse({ name: 'A', scheme: 'nitrowidgets' }))
  expect(warn).toHaveBeenCalledTimes(1)
  expect(String(warn.mock.calls[0]?.[0])).toContain('"nitrowidgets"')
  warn.mockRestore()
  expect(await readFile(f.appPath, 'utf8')).toBe(plist)
})
