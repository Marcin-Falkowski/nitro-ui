import { expect, test } from 'bun:test'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { bundle } from '../src/bundle'

const entry = resolve(import.meta.dir, 'fixtures/runtimeOrder/app.ts')

test('production bundle installs runtime globals before app top-level code', async () => {
  const assetCatalog = await mkdtemp(join(tmpdir(), 'nitro-order-'))
  try {
    const result = await bundle(entry, undefined, { mode: 'production', assetCatalog, platform: 'ios' })
    const chunks = result.output.filter((o) => o.type === 'chunk') as any[]
    const code: string = chunks.map((c) => c.code).join('\n')
    if (process.env.EVIDENCE_DIR) await writeFile(join(process.env.EVIDENCE_DIR, 'bundle.js'), code)
    const moduleIds: string[] = chunks.flatMap((c) => Object.keys(c.modules))
    const globalsModule = moduleIds.findIndex((id) => /nitro-ui-runtime[\\/]src[\\/]installGlobals\.ts$/.test(id))
    const appModule = moduleIds.findIndex((id) => id.endsWith('runtimeOrder/sideEffect.ts'))
    const globalsRegion = code.indexOf('installGlobals.ts')
    const marker = code.indexOf("console.log('TOP_LEVEL_MARKER_1152')") >= 0 ? code.indexOf("console.log('TOP_LEVEL_MARKER_1152')") : code.indexOf('TOP_LEVEL_MARKER_1152')
    console.log(`ORDER globalsModuleIdx=${globalsModule} sideEffectModuleIdx=${appModule} globalsRegionOffset=${globalsRegion} markerOffset=${marker}`)
    expect(marker).toBeGreaterThanOrEqual(0)
    expect(globalsRegion).toBeGreaterThanOrEqual(0)
    expect(globalsRegion).toBeLessThan(marker)
  } finally {
    await rm(assetCatalog, { recursive: true, force: true })
  }
})
