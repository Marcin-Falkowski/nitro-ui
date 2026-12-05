import { expect, test } from 'bun:test'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { bundle } from '../src/bundle'

const entry = resolve(import.meta.dir, 'fixtures/app.tsx')

async function bundledCode(platform: 'ios' | 'android') {
  const prefix = join(tmpdir(), 'nitro-scheduler-injection-')
  const assetCatalog = await mkdtemp(prefix)
  try {
    const result = await bundle(entry, undefined, { platform, assetCatalog })
    const chunk = result.output.find(output => output.type === 'chunk' && output.isEntry)
    if (chunk === undefined) throw new Error('Missing entry chunk')
    return chunk.code
  } finally {
    await rm(assetCatalog, { recursive: true, force: true })
  }
}

test('ios bundle injects the host task shim into scheduler', async () => {
  const code = await bundledCode('ios')
  expect(code).toContain('nitro-ui-runtime/internal/reactHostTask')
  expect(code).toContain('reactSetImmediate')
})

test('android bundle leaves scheduler untouched', async () => {
  const code = await bundledCode('android')
  expect(code).not.toContain('nitro-ui-runtime/internal/reactHostTask')
  expect(code).not.toContain('reactSetImmediate')
})
