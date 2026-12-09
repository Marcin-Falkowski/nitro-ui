import { afterAll, beforeAll, expect, test } from 'bun:test'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { build } from 'rolldown'
import { resolveOptions } from '../src/resolveOptions'

const files: Record<string, string> = {
  'config.prod.ts': 'config.prod.ts',
  'config.prod.ios.ts': 'config.prod.ios.ts',
  'dir/index.ts': 'dir/index.ts',
  'dir/index.android.tsx': 'dir/index.android.tsx',
  'native.ts': 'native.ts',
  'native.native.ts': 'native.native.ts',
  'Thing.nitro.ts': 'Thing.nitro.ts',
  'Thing.nitro.android.ts': 'Thing.nitro.android.ts',
}
const json: Record<string, string> = {
  'data.json': JSON.stringify({ file: 'data.json' }),
  'data.ios.json': JSON.stringify({ file: 'data.ios.json' }),
}

let directory: string
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), 'nitro-edge-'))
  for (const [name, contents] of Object.entries(files)) {
    const p = join(directory, name)
    await mkdir(dirname(p), { recursive: true })
    await writeFile(p, `export const file = ${JSON.stringify(contents)}\n`)
  }
  for (const [name, contents] of Object.entries(json)) await writeFile(join(directory, name), contents)
})
afterAll(async () => { await rm(directory, { recursive: true, force: true }) })

async function resolved(code: string, platform: 'ios' | 'android' | undefined) {
  const entry = join(directory, `entry-${crypto.randomUUID()}.ts`)
  await writeFile(entry, code)
  const result = await build({ input: entry, resolve: resolveOptions(platform), write: false, logLevel: 'silent' })
  return /"([^"]+\.(?:ts|tsx|json))"/.exec(result.output[0].code)?.[1]
}
const re = (s: string) => `export { file } from ${JSON.stringify(s)}\n`

test('dotted basename resolves platform file', async () => {
  expect(await resolved(re('./config.prod'), 'ios')).toBe('config.prod.ios.ts')
  expect(await resolved(re('./config.prod'), 'android')).toBe('config.prod.ts')
})
test('folder index.android.tsx wins over index.ts (Metro order)', async () => {
  expect(await resolved(re('./dir'), 'android')).toBe('dir/index.android.tsx')
  expect(await resolved(re('./dir'), 'ios')).toBe('dir/index.ts')
})
test('.native files are not loaded', async () => {
  expect(await resolved(re('./native'), 'ios')).toBe('native.ts')
})
test('nitro spec platform file', async () => {
  expect(await resolved(re('./Thing.nitro'), 'android')).toBe('Thing.nitro.android.ts')
  expect(await resolved(re('./Thing.nitro'), 'ios')).toBe('Thing.nitro.ts')
})
test('json platform file', async () => {
  expect(await resolved(`import d from './data'\nexport const file = d.file\n`, 'ios')).toBe('data.ios.json')
  expect(await resolved(`import d from './data'\nexport const file = d.file\n`, undefined)).toBe('data.json')
})
