import { expect, test } from 'bun:test'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { dev } from 'rolldown/experimental'

// Reproducer for https://github.com/margelo/nitro-ui/issues/1146 (fails until the bug is fixed).
// `./foo` resolves to foo.js. After foo.ts, which the resolver prefers, is created and the importer is
// edited, the bundle served by the dev server (see /app.js in src/dev.ts) should import foo.ts.
test('serves the newly created higher-priority file after the importer changes', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'nitro-ui-resolve-'))
  const entry = join(directory, 'entry.ts')
  const importer = (comment: string) => `import { which } from './foo'\nglobalThis.nitroResolved = which // ${comment}\n`
  await writeFile(join(directory, 'foo.js'), "export const which = 'js'\n")
  await writeFile(entry, importer('before'))

  let latest = ''
  const engine = await dev({
    input: entry,
    platform: 'neutral',
    resolve: { conditionNames: ['nitro-ui'], mainFields: ['module', 'main'] },
    preserveEntrySignatures: false,
    experimental: { devMode: { implement: '', lazy: false } },
  }, { file: 'app.js', format: 'esm', codeSplitting: false }, {
    watch: { skipWrite: true, watcher: { usePolling: true, pollInterval: 50 } },
    onOutput(result) {
      if (!(result instanceof Error)) latest = result.output[0].code
    },
  })
  try {
    await engine.run()
    await engine.registerClient('resolution-test')
    await engine.ensureLatestBuildOutput()
    expect(latest).toContain('"js"')
    await engine.notifyPayloadDelivered('app.js')

    await writeFile(join(directory, 'foo.ts'), "export const which = 'ts'\n")
    await Bun.sleep(1000)
    await writeFile(entry, importer('after'))
    await Bun.sleep(1000)
    await engine.ensureLatestBuildOutput()
    expect(latest).toContain('"ts"')
  } finally {
    await engine.close()
    await rm(directory, { recursive: true, force: true })
  }
}, 20000)
