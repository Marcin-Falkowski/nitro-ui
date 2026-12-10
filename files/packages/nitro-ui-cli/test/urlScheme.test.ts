import { expect, spyOn, test } from 'bun:test'
import { cp, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { appConfigSchema } from '../src/appConfig'
import { prepareURLScheme } from '../src/iosWidgetsProject'

const example = resolve(import.meta.dir, '../../../apps/widgets-example')

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), 'scheme-'))
  await cp(join(example, 'ios'), join(root, 'ios'), { recursive: true })
  return root
}
const count = (s: string, sub: string) => s.split(sub).length - 1

test('scheme validation', () => {
  expect(appConfigSchema.safeParse({ name: 'A', scheme: 'my-app.x+y' }).success).toBe(true)
  expect(appConfigSchema.safeParse({ name: 'A', scheme: 'MyApp' }).success).toBe(false)
  expect(appConfigSchema.safeParse({ name: 'A', scheme: '1app' }).success).toBe(false)
})

test('adds URL types to the app plist only, idempotently, and removes them when unset', async () => {
  const root = await fixture()
  const app = join(root, 'ios/NitroUI/Info.plist')
  const ext = join(root, 'ios/NitroUIWidgets/Info.plist')
  const appBefore = await readFile(app, 'utf8')
  const extBefore = await readFile(ext, 'utf8')
  const config = appConfigSchema.parse({ name: 'WidgetsExample', scheme: 'nitrowidgets' })
  expect(await prepareURLScheme(root, config)).toEqual(['NITRO_URL_SCHEME = nitrowidgets'])
  const once = await readFile(app, 'utf8')
  console.log('APP PLIST AFTER\n' + once)
  expect(count(once, '<key>CFBundleURLTypes</key>')).toBe(1)
  expect(once).toContain('<string>$(NITRO_URL_SCHEME)</string>')
  expect(count(once, '<dict>')).toBe(count(once, '</dict>'))
  expect(once.trimEnd().endsWith('</array>\n</dict>\n</plist>')).toBe(true)
  expect(await readFile(ext, 'utf8')).toBe(extBefore)
  await prepareURLScheme(root, config)
  expect(await readFile(app, 'utf8')).toBe(once)
  const unset = appConfigSchema.parse({ name: 'WidgetsExample' })
  expect(await prepareURLScheme(root, unset)).toEqual([])
  expect(await readFile(app, 'utf8')).toBe(appBefore)
})

test('leaves an existing CFBundleURLTypes alone and warns when the scheme is missing', async () => {
  const root = await fixture()
  const app = join(root, 'ios/NitroUI/Info.plist')
  const original = await readFile(app, 'utf8')
  const custom = original.replace('</dict>\n</plist>', '\t<key>CFBundleURLTypes</key>\n\t<array>\n\t\t<dict>\n\t\t\t<key>CFBundleURLSchemes</key>\n\t\t\t<array>\n\t\t\t\t<string>other</string>\n\t\t\t</array>\n\t\t</dict>\n\t</array>\n</dict>\n</plist>')
  await writeFile(app, custom)
  const warn = spyOn(console, 'warn').mockImplementation(() => {})
  await prepareURLScheme(root, appConfigSchema.parse({ name: 'WidgetsExample', scheme: 'nitrowidgets' }))
  expect(warn).toHaveBeenCalledTimes(1)
  expect(await readFile(app, 'utf8')).toBe(custom)
  warn.mockRestore()
})
