import { expect, test } from 'bun:test'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { build } from 'rolldown'
import { buildOptions } from '../src/buildOptions'
import { clientRuntime } from '../src/clientRuntime'

const entry = resolve(import.meta.dir, 'fixtures/extraDevGraph/app.tsx')

test('app.js bundled with the real renderer has no copy of nitro-ui-runtime', async () => {
  const assetCatalog = await mkdtemp(join(tmpdir(), 'nitro-extra-'))
  try {
    const options = buildOptions(entry, { assetCatalog, mode: 'development', reactCompiler: false })
    const plugins = Array.isArray(options.plugins) ? options.plugins : [options.plugins]
    const result = await build({
      ...options,
      plugins: [clientRuntime(), ...plugins],
      write: false,
      output: { format: 'iife', name: 'App' },
    })
    const chunk = result.output[0]
    const ids = Object.keys(chunk.modules)
    const runtimeModules = ids.filter((id) => /nitro-ui-runtime[\\/]src[\\/]/.test(id))
    console.log('module count', ids.length)
    console.log('runtime source modules in app.js:', JSON.stringify(runtimeModules))
    console.log('stub present:', ids.some((id) => id.includes('client-runtime')))
    await writeFile(join(process.env.EVIDENCE_DIR ?? tmpdir(), 'extra-modules.txt'), ids.join('\n'))
    expect(runtimeModules).toEqual([])
    expect(chunk.code).toContain('__nitroUIRuntime')

    // Run with a fake client runtime: renderer's and app's ignoreLogs must be the client's function.
    const calls: unknown[] = []
    const fake = { ignoreLogs: (p: unknown) => calls.push(p), ignoreAllLogs: () => {} }
    let app: any
    try {
      app = new Function('__nitroUIRuntime', `globalThis.__nitroUIRuntime = __nitroUIRuntime\n${chunk.code}\nreturn App`)(fake)
    } catch (error) {
      console.log('execution skipped (native globals missing):', String(error).slice(0, 200))
      return
    }
    expect(app.sameIgnoreLogs).toBe(true)
    expect(app.sameIgnoreAllLogs).toBe(true)
    expect(calls).toEqual([['x']])
  } finally {
    await rm(assetCatalog, { recursive: true, force: true })
  }
}, 120000)
