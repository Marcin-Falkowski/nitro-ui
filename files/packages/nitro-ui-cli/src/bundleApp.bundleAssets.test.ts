import { expect, test } from 'bun:test'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { bundleApp } from './bundleApp'

async function withTempDir(run: (dir: string) => Promise<void>) {
  const dir = await mkdtemp(join(tmpdir(), 'nitro-cli-bundle-assets-test-'))
  try {
    await run(dir)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

test('bundleApp rejects bundle-assets-dir outside dirname(output)/assets', async () => {
  await withTempDir(async dir => {
    await writeFile(
      join(dir, 'package.json'),
      JSON.stringify({ name: 'fixture', version: '1.0.0', nitro: { entry: './app.ts' } }),
    )
    await writeFile(join(dir, 'app.ts'), 'export default 1\n')

    await expect(
      bundleApp({
        root: dir,
        release: false,
        output: 'dist/main.js',
        entry: undefined,
        assetCatalog: undefined,
        androidAssetsDirectory: undefined,
        bundleAssetsDirectory: 'wrong-assets',
        staticFrameworkOutput: undefined,
        platform: undefined,
        xcode: false,
      }),
    ).rejects.toThrow('--bundle-assets-dir must be the assets directory next to --output, where the bundle loads its images.')
  })
})
