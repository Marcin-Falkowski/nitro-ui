import { expect, test } from 'bun:test'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { bundleApp } from './bundleApp'

async function withApp(run: (root: string) => Promise<void>) {
  const root = await mkdtemp(join(tmpdir(), 'nitro-cli-bundle-app-test-'))
  try {
    await writeFile(join(root, 'package.json'), JSON.stringify({ name: 'app', version: '1.0.0' }))
    await writeFile(join(root, 'nitro.json'), JSON.stringify({ entry: 'index.ts' }))
    await writeFile(join(root, 'index.ts'), 'export default 1\n')
    await run(root)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}

test('bundleApp requires bundle-assets-dir to be dist/assets next to output', async () => {
  await withApp(async root => {
    await expect(
      bundleApp({
        root,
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
