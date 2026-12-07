import { expect, test } from 'bun:test'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { SourceMapConsumer } from 'source-map-js'
import { bundleStaticFramework } from '../src/release'

const entry = resolve(import.meta.dir, 'fixtures/app.tsx')

function firstMappedPosition(map: string) {
  const consumer = new SourceMapConsumer(map)
  let found: { generatedLine: number, generatedColumn: number, source: string, originalLine: number, originalColumn: number } | undefined
  consumer.eachMapping((mapping) => {
    if (found !== undefined) return
    if (mapping.source === null || mapping.originalLine === null || mapping.originalColumn === null) return
    found = {
      generatedLine: mapping.generatedLine,
      generatedColumn: mapping.generatedColumn,
      source: mapping.source,
      originalLine: mapping.originalLine,
      originalColumn: mapping.originalColumn,
    }
  })
  return found
}

test('release static framework bundling emits a composed Hermes source map', async () => {
  const root = await mkdtemp(join(tmpdir(), 'nitro-release-sourcemap-'))
  try {
    const bytecode = join(root, 'main.hbc')
    const framework = join(root, 'NitroUIFramework.c')
    const assets = join(root, 'assets')
    const sourceMap = join(root, 'maps', 'main.hbc.map')

    await bundleStaticFramework(entry, bytecode, framework, assets, 'android', false, { root, entries: [] }, sourceMap)

    expect(existsSync(bytecode)).toBe(true)
    expect(existsSync(framework)).toBe(true)
    expect(existsSync(sourceMap)).toBe(true)

    const raw = await readFile(sourceMap, 'utf8')
    const json = JSON.parse(raw)
    expect(json.file).toBe('main.hbc')
    expect(Array.isArray(json.sources)).toBe(true)
    expect(json.sources.length).toBeGreaterThan(0)
    expect(Array.isArray(json.sourcesContent)).toBe(true)
    expect(json.sourcesContent.length).toBe(json.sources.length)
    expect('x_hermes_function_offsets' in json).toBe(true)

    const mapped = firstMappedPosition(raw)
    expect(mapped).toBeDefined()
    expect(mapped?.originalLine).toBeGreaterThan(0)

    console.log('FIRST_MAPPED_SOURCE=' + mapped?.source)
    console.log('ALL_SOURCES=' + JSON.stringify(json.sources))
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
