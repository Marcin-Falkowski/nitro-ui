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

test('macos bundle falls back to the ios value when macos is omitted', async () => {
  const code = await bundledCode('macosSelect.ts', 'macos')
  console.log('--- macosSelect (macos) ---\n' + code)
  expect(code).toContain('ios-only-value')
  expect(code).not.toContain('android-only-value')
  expect(code).not.toContain('Platform.select')
})

test('macos bundle keeps only the macos value when present (identifier and quoted keys)', async () => {
  const code = await bundledCode('macosSelect.ts', 'macos')
  expect(code).toContain('mac-value')
  expect(code).not.toContain('ios-mac-sibling')
  expect(code).not.toContain('android-mac-sibling')
  expect(code).toContain('quoted-mac')
  expect(code).not.toContain('quoted-ios')
})

test('ios bundle ignores the macos value', async () => {
  const code = await bundledCode('macosSelect.ts', 'ios')
  expect(code).toContain('ios-mac-sibling')
  expect(code).not.toContain('mac-value')
  expect(code).not.toContain('quoted-mac')
})

test('PARITY: macos: undefined literal falls back to ios like runtime Platform.select', async () => {
  const code = await bundledCode('macosUndefinedLiteral.ts', 'macos')
  console.log('--- macosUndefinedLiteral (macos) ---\n' + code)
  expect(code).toContain('ios-fallback-explicit')
})

test('PARITY: macos: <undefined variable> falls back to ios like runtime Platform.select', async () => {
  const code = await bundledCode('macosUndefinedVariable.ts', 'macos')
  console.log('--- macosUndefinedVariable (macos) ---\n' + code)
  expect(code).toContain('ios-fallback-variable')
})

test('INFO: Platform.OS === "ios" check in a macos bundle', async () => {
  const code = await bundledCode('macosOS.ts', 'macos')
  console.log('--- macosOS (macos) ---\n' + code)
  expect(code).toContain('"macos"')
  console.log('keeps ios branch:', code.includes('os-ios-branch'), 'keeps android branch:', code.includes('os-android-branch'))
})
