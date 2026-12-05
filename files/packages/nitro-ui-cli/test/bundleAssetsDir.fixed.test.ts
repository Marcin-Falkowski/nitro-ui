import { expect, test } from 'bun:test'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { bundleApp } from '../src/bundleApp'

async function withTempDir<T>(run: (dir: string) => Promise<T>): Promise<T> {
  const dir = await mkdtemp(join(tmpdir(), 'nitro-cli-bundle-assets-fixed-'))
  try {
    return await run(dir)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

async function makeApp(root: string, source: string) {
  await mkdir(join(root, 'src'), { recursive: true })
  await writeFile(join(root, 'package.json'), JSON.stringify({ name: 'fixture', version: '1.0.0', type: 'module' }))
  await writeFile(join(root, 'app.json'), JSON.stringify({ name: 'Fixture', displayName: 'Fixture' }))
  await writeFile(join(root, 'nitro.json'), JSON.stringify({ entry: 'src/app.tsx' }))
  await writeFile(join(root, 'src', 'app.tsx'), source)
}

test('bundleApp rejects bundle-assets-dir away from output/assets', async () => {
  await withTempDir(async root => {
    await makeApp(root, 'export default 1\n')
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

test('bundleApp rejects font imports without native asset packaging even with bundle-assets-dir', async () => {
  await withTempDir(async root => {
    await mkdir(join(root, 'src', 'fonts'), { recursive: true })
    await writeFile(join(root, 'src', 'fonts', 'demo.ttf'), Buffer.from([0]))
    await makeApp(root, "import './fonts/demo.ttf'\nexport default 1\n")
    await expect(
      bundleApp({
        root,
        release: false,
        output: 'dist/main.js',
        entry: undefined,
        assetCatalog: undefined,
        androidAssetsDirectory: undefined,
        bundleAssetsDirectory: 'dist/assets',
        staticFrameworkOutput: undefined,
        platform: undefined,
        xcode: false,
      }),
    ).rejects.toThrow('Font and SVG imports require --asset-catalog or --android-assets-dir, as a bundle carries only bitmap images. Rebuild the app to package its native assets.')
  })
})
