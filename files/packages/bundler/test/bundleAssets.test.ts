import { expect, test } from 'bun:test'
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { bundle } from '../src/bundle'

const fixtureImage = resolve(import.meta.dir, 'fixtures/plugins/icon.svg')

async function withTempDir(run: (dir: string) => Promise<void>) {
  const dir = await mkdtemp(join(tmpdir(), 'nitro-bundle-assets-test-'))
  try {
    await run(dir)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

test('bundle-assets-dir writes bitmap assets and omits vectors', async () => {
  await withTempDir(async root => {
    const entry = join(root, 'app.ts')
    const outDir = join(root, 'dist')
    const assetsDir = join(outDir, 'assets')
    const pngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aJkQAAAAASUVORK5CYII='
    await writeFile(join(root, 'pixel.png'), Buffer.from(pngBase64, 'base64'))
    await writeFile(entry, `import png from './pixel.png';\nimport svg from ${JSON.stringify(fixtureImage)};\nexport default [png, svg];\n`)

    await bundle(entry, join(outDir, 'main.js'), { bundleAssetsDirectory: assetsDir })

    const files = (await readdir(assetsDir)).sort()
    expect(files.length).toBe(1)
    expect(files[0]).toMatch(/^nitro_image_[0-9a-f]+@1x\.png$/)
    const bytes = await readFile(join(assetsDir, files[0]))
    expect(bytes.length).toBeGreaterThan(0)
  })
})

test('bundle-assets-dir without native asset outputs still rejects font/vector imports', async () => {
  await withTempDir(async root => {
    const entry = join(root, 'app.ts')
    await writeFile(entry, `import svg from ${JSON.stringify(fixtureImage)};\nexport default svg;\n`)

    await expect(bundle(entry, join(root, 'dist/main.js'), { bundleAssetsDirectory: join(root, 'dist/assets') })).rejects.toThrow(
      'Font and SVG imports require --asset-catalog or --android-assets-dir, as a bundle carries only bitmap images. Rebuild the app to package its native assets.',
    )
  })
})
