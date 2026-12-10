import { expect, test } from 'bun:test'
import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { appConfigSchema } from '../src/appConfig'
import { prepareURLScheme } from '../src/iosWidgetsProject'

const appPlist = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>CFBundleName</key>
	<string>App</string>
	<key>UIApplicationSceneManifest</key>
	<dict>
		<key>UIApplicationSupportsMultipleScenes</key>
		<false/>
	</dict>
</dict>
</plist>
`
const extPlist = `<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0">
<dict>
	<key>NSExtension</key>
	<dict>
		<key>NSExtensionPointIdentifier</key>
		<string>com.apple.widgetkit-extension</string>
	</dict>
</dict>
</plist>
`
const pbxproj = `
				INFOPLIST_FILE = NitroUI/Info.plist;
				INFOPLIST_FILE = "NitroUIWidgets/Info.plist";
`

async function makeRoot(app: string): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), 'scheme-'))
  await mkdir(join(root, 'ios/NitroUI.xcodeproj'), { recursive: true })
  await mkdir(join(root, 'ios/NitroUI'), { recursive: true })
  await mkdir(join(root, 'ios/NitroUIWidgets'), { recursive: true })
  await writeFile(join(root, 'ios/NitroUI.xcodeproj/project.pbxproj'), pbxproj)
  await writeFile(join(root, 'ios/NitroUI/Info.plist'), app)
  await writeFile(join(root, 'ios/NitroUIWidgets/Info.plist'), extPlist)
  return root
}

function count(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1
}

test('adds the scheme once, skips extensions, and removes it again', async () => {
  const root = await makeRoot(appPlist)
  const withScheme = appConfigSchema.parse({ name: 'App', scheme: 'myapp' })
  const first = await prepareURLScheme(root, withScheme)
  const second = await prepareURLScheme(root, withScheme)
  expect(first).toEqual(['NITRO_URL_SCHEME = myapp'])
  expect(second).toEqual(['NITRO_URL_SCHEME = myapp'])
  const app = await readFile(join(root, 'ios/NitroUI/Info.plist'), 'utf8')
  console.log('APP PLIST AFTER ADD:\n' + app)
  expect(count(app, '<key>CFBundleURLTypes</key>')).toBe(1)
  expect(count(app, '$(NITRO_URL_SCHEME)')).toBe(1)
  // The block must be inside the top-level dict, right before its closing tag.
  expect(app.trimEnd().endsWith('</array>\n</dict>\n</plist>')).toBe(true)
  const ext = await readFile(join(root, 'ios/NitroUIWidgets/Info.plist'), 'utf8')
  expect(ext).toBe(extPlist)

  const without = appConfigSchema.parse({ name: 'App' })
  expect(await prepareURLScheme(root, without)).toEqual([])
  const removed = await readFile(join(root, 'ios/NitroUI/Info.plist'), 'utf8')
  expect(removed).toBe(appPlist)
})

test('leaves an existing CFBundleURLTypes alone', async () => {
  const existing = appPlist.replace('</dict>\n</plist>', '\t<key>CFBundleURLTypes</key>\n\t<array>\n\t\t<dict>\n\t\t\t<key>CFBundleURLSchemes</key>\n\t\t\t<array>\n\t\t\t\t<string>other</string>\n\t\t\t</array>\n\t\t</dict>\n\t</array>\n</dict>\n</plist>')
  const root = await makeRoot(existing)
  const warnings: string[] = []
  const original = console.warn
  console.warn = (...args: unknown[]) => { warnings.push(args.join(' ')) }
  try {
    await prepareURLScheme(root, appConfigSchema.parse({ name: 'App', scheme: 'myapp' }))
  } finally {
    console.warn = original
  }
  expect(await readFile(join(root, 'ios/NitroUI/Info.plist'), 'utf8')).toBe(existing)
  expect(warnings.length).toBe(1)
  console.log('WARNING: ' + warnings[0])
})

test('rejects non-lowercase schemes', () => {
  expect(appConfigSchema.safeParse({ name: 'App', scheme: 'MyApp' }).success).toBe(false)
  expect(appConfigSchema.safeParse({ name: 'App', scheme: 'my-app.v2' }).success).toBe(true)
})
