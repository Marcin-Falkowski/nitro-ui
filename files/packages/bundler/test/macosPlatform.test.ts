import { expect, test } from 'bun:test'
import { resolve } from 'node:path'
import { build } from 'rolldown'
import { inlinePlatform, type BundlePlatform } from '../src/inlinePlatform'

async function bundledCode(fixture: string, platform: BundlePlatform) {
  const result = await build({
    input: resolve(import.meta.dir, 'fixtures/platform', fixture),
    plugins: [inlinePlatform(platform)],
    external: ['nitro-ui-core'],
    write: false,
  })
  return result.output[0].code
}

test('macOS bundles inline Platform.OS and select macos value, falling back to ios', async () => {
  const code = await bundledCode('macosSelect.ts', 'macos')
  console.log('--- macos bundle ---\n' + code)
  expect(code).toContain('macos-a')
  expect(code).not.toContain('ios-a')
  expect(code).not.toContain('android-a')
  expect(code).toContain('ios-b')
  expect(code).not.toContain('android-b')
  expect(code).toContain('"macos"')
  expect(code).not.toContain('Platform.select')
  expect(code).not.toContain('Platform.OS')
})

test('iOS bundles drop the macos value', async () => {
  const code = await bundledCode('macosSelect.ts', 'ios')
  expect(code).toContain('ios-a')
  expect(code).not.toContain('macos-a')
  expect(code).not.toContain('android-a')
})

test('Android bundles drop the macos value', async () => {
  const code = await bundledCode('macosSelect.ts', 'android')
  expect(code).toContain('android-a')
  expect(code).not.toContain('macos-a')
  expect(code).not.toContain('ios-a')
})

test('existing app.ts fixture (no macos key) falls back to ios on macOS', async () => {
  const code = await bundledCode('app.ts', 'macos')
  expect(code).toContain('ios-value')
  expect(code).not.toContain('android-value')
})

test('explicit macos: undefined matches runtime Platform.select (falls back to ios)', async () => {
  const code = await bundledCode('macosUndefined.ts', 'macos')
  console.log('--- macos undefined bundle ---\n' + code)
  expect(code).toContain('ios-c')
})
