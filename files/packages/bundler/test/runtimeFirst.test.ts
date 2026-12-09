import { expect, test } from 'bun:test'
import { mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { bundle } from '../src/bundle'
import { splitStaticFramework } from '../src/staticFramework'

const dir = resolve(import.meta.dir, 'fixtures/runtimeFirst')
const evidence = process.env.EVIDENCE_DIR ?? tmpdir()

async function withCatalog<T>(fn: (catalog: string) => Promise<T>) {
  const catalog = await mkdtemp(join(tmpdir(), 'rf-'))
  try { return await fn(catalog) } finally { await rm(catalog, { recursive: true, force: true }) }
}

test('release IIFE evaluates installGlobals before a top-level console.log module', async () => {
  const result = await withCatalog(c => bundle(join(dir, 'app.ts'), undefined, { mode: 'production', platform: 'ios', assetCatalog: c, reactCompiler: false }))
  const chunk = result.output.find(o => o.type === 'chunk')!
  if (chunk.type !== 'chunk') throw new Error('no chunk')
  await mkdir(evidence, { recursive: true })
  await writeFile(join(evidence, 'release-iife.js'), chunk.code)
  const ids = Object.keys(chunk.modules)
  const runtimeIdx = ids.findIndex(id => /nitro-ui-runtime[\\/]src[\\/]installGlobals/.test(id))
  const effectIdx = ids.findIndex(id => id.endsWith('runtimeFirst/sideEffect.ts'))
  const regions = chunk.code.split('\n').filter(l => l.startsWith('//#region')).map(l => l.slice(10))
  const rRegion = regions.findIndex(r => /installGlobals/.test(r))
  const eRegion = regions.findIndex(r => /sideEffect/.test(r))
  const markerPos = chunk.code.indexOf('RUNTIME_FIRST_MARKER')
  console.log(`moduleOrder runtime=${runtimeIdx} sideEffect=${effectIdx} regionOrder runtime=${rRegion} sideEffect=${eRegion} regions=${regions.length} markerPos=${markerPos}`)
  expect(runtimeIdx).toBeGreaterThanOrEqual(0)
  expect(effectIdx).toBeGreaterThanOrEqual(0)
  expect(markerPos).toBeGreaterThanOrEqual(0)
  if (rRegion >= 0 && eRegion >= 0) expect(rRegion).toBeLessThan(eRegion)
  expect(runtimeIdx).toBeLessThan(effectIdx)
}, 120000)

test('entry default and named exports are preserved', async () => {
  const result = await withCatalog(c => bundle(join(dir, 'exporting.ts'), undefined, { mode: 'production', platform: 'ios', assetCatalog: c, reactCompiler: false }))
  const chunk = result.output.find(o => o.type === 'chunk')!
  if (chunk.type !== 'chunk') throw new Error('no chunk')
  console.log(`exports=${JSON.stringify(chunk.exports)}`)
  expect(chunk.exports).toContain('default')
  expect(chunk.exports).toContain('named')
  expect(chunk.code).toContain('NAMED_EXPORT_VALUE')
}, 120000)

test('static framework split still succeeds and keeps the app module', async () => {
  const split = await withCatalog(c => splitStaticFramework(join(dir, 'app.ts'), { mode: 'production', platform: 'ios', assetCatalog: c, reactCompiler: false }))
  await writeFile(join(evidence, 'split-app.js'), split.app)
  await writeFile(join(evidence, 'split-framework.js'), split.framework)
  console.log(`split app has marker=${split.app.includes('RUNTIME_FIRST_MARKER')} framework has marker=${split.framework.includes('RUNTIME_FIRST_MARKER')}`)
  expect(split.app).toContain('RUNTIME_FIRST_MARKER')
  expect(split.framework).not.toContain('RUNTIME_FIRST_MARKER')
}, 120000)
