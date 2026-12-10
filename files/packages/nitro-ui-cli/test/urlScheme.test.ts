import { expect, spyOn, test } from 'bun:test'
import { cp, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readAppConfig } from '../src/appConfig'
import { prepareAppGroup, prepareURLScheme } from '../src/iosWidgetsProject'

const example = join(import.meta.dir, '../../../apps/widgets-example')

async function fixture(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), 'nitro-scheme-'))
  await cp(join(example, 'ios'), join(root, 'ios'), { recursive: true })
  await cp(join(example, 'app.json'), join(root, 'app.json'))
  return root
}
const read = (p: string) => readFile(p, 'utf8')
const count = (s: string, sub: string) => s.split(sub).length - 1

test('adds URL types to the app plist only, idempotently, and removes them', async () => {
  const root = await fixture()
  const appPlist = join(root, 'ios/NitroUI/Info.plist')
  const widgetPlist = join(root, 'ios/NitroUIWidgets/Info.plist')
  const config = await readAppConfig(root)
  expect(config.scheme).toBe('nitrowidgets')
  expect((await read(appPlist)).includes('CFBundleURLTypes')).toBe(false)
  await prepareAppGroup(root, config)
  const afterGroup = await read(appPlist)
  const widgetBefore = await read(widgetPlist)
  const settings = await prepareURLScheme(root, config)
  expect(settings).toEqual(['NITRO_URL_SCHEME = nitrowidgets'])
  const once = await read(appPlist)
  expect(count(once, '<key>CFBundleURLTypes</key>')).toBe(1)
  expect(count(once, '<string>$(NITRO_URL_SCHEME)</string>')).toBe(1)
  expect(once.trimEnd().endsWith('</dict>\n</plist>')).toBe(true)
  expect(await read(widgetPlist)).toBe(widgetBefore)
  await prepareURLScheme(root, config)
  expect(await read(appPlist)).toBe(once)
  const removed = await prepareURLScheme(root, { ...config, scheme: undefined })
  expect(removed).toEqual([])
  expect(await read(appPlist)).toBe(afterGroup)
})

test('warns and leaves an existing different CFBundleURLTypes alone', async () => {
  const root = await fixture()
  const appPlist = join(root, 'ios/NitroUI/Info.plist')
  const config = await readAppConfig(root)
  const original = await read(appPlist)
  const end = original.lastIndexOf('</dict>')
  const custom = `${original.slice(0, end)}\t<key>CFBundleURLTypes</key>\n\t<array>\n\t\t<dict>\n\t\t\t<key>CFBundleURLSchemes</key>\n\t\t\t<array>\n\t\t\t\t<string>other</string>\n\t\t\t</array>\n\t\t</dict>\n\t</array>\n${original.slice(end)}`
  await writeFile(appPlist, custom)
  const warn = spyOn(console, 'warn').mockImplementation(() => {})
  await prepareURLScheme(root, config)
  expect(warn).toHaveBeenCalledTimes(1)
  expect(String(warn.mock.calls[0]?.[0])).toContain('nitrowidgets')
  expect(await read(appPlist)).toBe(custom)
  warn.mockRestore()
})
