import { expect, test } from 'bun:test'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { bundle, type BundleOptions } from '../src/bundle'

const root = resolve(import.meta.dir, 'fixtures/androidResources')
const entry = resolve(root, 'app.ts')
type File = { fileName: string; source: string | number[] }

function temp() { return mkdtemp(join(tmpdir(), 'nitro-res-')) }
function listing(dir: string) { return existsSync(dir) ? (readdirSync(dir, { recursive: true }) as string[]).map(String).sort() : [] }

async function build(files: File[], options: Partial<BundleOptions> = {}, post = false, file?: string) {
  const appPlugins = { root, entries: [['./emitPlugin.ts', { files, post }]] as any }
  const result = await bundle(entry, file, { reactCompiler: false, appPlugins, ...options })
  return result.output.map(o => o.fileName)
}

const spinner = { fileName: 'android/res/drawable-anydpi/spinner.xml', source: '<animated-vector/>' }

test('android build writes resource and removes it from output', async () => {
  const dir = await temp()
  const outputs = await build([spinner], { platform: 'android', androidAssetsDirectory: dir })
  console.log('outputs:', JSON.stringify(outputs), 'dir:', JSON.stringify(listing(dir)))
  expect(outputs.some(n => n.startsWith('android/'))).toBe(false)
  expect(readFileSync(join(dir, 'drawable-anydpi/spinner.xml'), 'utf8')).toBe('<animated-vector/>')
})

test('post-ordered app plugin emit is picked up', async () => {
  const dir = await temp()
  const outputs = await build([spinner], { platform: 'android', androidAssetsDirectory: dir }, true)
  expect(outputs.some(n => n.startsWith('android/'))).toBe(false)
  expect(existsSync(join(dir, 'drawable-anydpi/spinner.xml'))).toBe(true)
})

test('binary source is written byte for byte', async () => {
  const dir = await temp()
  const bytes = [0x89, 0x50, 0x4e, 0x47, 0, 255, 1, 2]
  await build([{ fileName: 'android/res/drawable-nodpi/dot.9.png', source: bytes }], { platform: 'android', androidAssetsDirectory: dir })
  expect([...readFileSync(join(dir, 'drawable-nodpi/dot.9.png'))]).toEqual(bytes)
})

test('stale resource removed on next build', async () => {
  const dir = await temp()
  await build([spinner], { platform: 'android', androidAssetsDirectory: dir })
  await build([], { platform: 'android', androidAssetsDirectory: dir })
  console.log('after second build:', JSON.stringify(listing(dir)))
  expect(existsSync(join(dir, 'drawable-anydpi/spinner.xml'))).toBe(false)
})

test('iOS build drops resource from output and catalog', async () => {
  const catalog = await temp()
  const outputs = await build([spinner], { platform: 'ios', assetCatalog: catalog })
  expect(outputs.some(n => n.startsWith('android/'))).toBe(false)
  expect(listing(catalog).some(n => n.includes('spinner'))).toBe(false)
})

test('no-platform build drops resource', async () => {
  const outputs = await build([spinner])
  expect(outputs.some(n => n.startsWith('android/'))).toBe(false)
})

test('written bundle file has no android folder next to it', async () => {
  const out = await temp()
  const assets = await temp()
  await build([spinner], { platform: 'android', androidAssetsDirectory: join(assets, 'a') }, false, join(out, 'main.js'))
  console.log('out dir:', JSON.stringify(listing(out)))
  expect(listing(out)).toEqual(['main.js'])
  expect(existsSync(join(assets, 'a/drawable-anydpi/spinner.xml'))).toBe(true)
})

test('assets outside android/res are untouched', async () => {
  const dir = await temp()
  const outputs = await build([{ fileName: 'other/x.txt', source: 'x' }, { fileName: 'android/other.txt', source: 'y' }], { platform: 'android', androidAssetsDirectory: dir })
  expect(outputs).toContain('other/x.txt')
  expect(outputs).toContain('android/other.txt')
})

const accepted = [
  ['android/res/drawable-en-rUS/a.png'],
  ['android/res/drawable-b+sr+Latn/a.png'],
  ['android/res/drawable-night-v31/a.xml'],
  ['android/res/font/inter.ttf', 'android/res/font/family.xml'.replace('family', 'fam')],
  ['android/res/drawable-anydpi/a.xml', 'android/res/drawable-v24/a.xml'],
]
for (const names of accepted) {
  test(`accepts ${names.join(', ')}`, async () => {
    const dir = await temp()
    await build(names.map(fileName => ({ fileName, source: 'x' })), { platform: 'android', androidAssetsDirectory: dir })
    for (const name of names) expect(existsSync(join(dir, name.slice('android/res/'.length)))).toBe(true)
  })
}

const rejected: [string[], string][] = [
  [['android/res/drawable/a.xml'], 'drawable-anydpi or drawable-nodpi'],
  [['android/res/values/a.xml'], "Can't add android/res/values/a.xml"],
  [['android/res/font/a.png'], "Can't add android/res/font/a.png"],
  [['android/res/drawable-anydpi/Abc.xml'], "Can't add"],
  [['android/res/drawable-anydpi/sub/a.xml'], "Can't add"],
  [['android/res/drawable-anydpi/a.9.xml'], "Can't add"],
  [['android/res/drawable-anydpi/switch.xml'], 'Java keyword'],
  [['android/res/font/true.ttf'], 'Java keyword'],
  [['android/res/drawable-anydpi/nitro_x.xml'], 'start with nitro_'],
  [['android/res/drawable-anydpi/a.xml', 'android/res/drawable-anydpi/a.png'], 'same resource'],
  [['android/res/drawable-ANYDPI/a.xml', 'android/res/drawable-anydpi/a.xml'], 'same resource'],
]
for (const [names, message] of rejected) {
  test(`rejects ${names.join(', ')} on android`, async () => {
    const dir = await temp()
    await expect(build(names.map(fileName => ({ fileName, source: 'x' })), { platform: 'android', androidAssetsDirectory: dir })).rejects.toThrow(message)
  })
}

test('iOS build also rejects invalid android resource', async () => {
  const catalog = await temp()
  await expect(build([{ fileName: 'android/res/drawable-anydpi/switch.xml', source: 'x' }], { platform: 'ios', assetCatalog: catalog })).rejects.toThrow('Java keyword')
})
