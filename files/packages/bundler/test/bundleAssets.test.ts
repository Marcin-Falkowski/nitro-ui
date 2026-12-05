import { expect, test } from 'bun:test'
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { bundle } from '../src/bundle'

async function withTempDir(run: (dir: string) => Promise<void>) {
  const dir = await mkdtemp(join(tmpdir(), 'nitro-bundle-assets-test-'))
  try {
    await run(dir)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

test('bundle-assets-dir writes imported bitmap files and allows bundling without native asset outputs', async () => {
  await withTempDir(async dir => {
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+yF9sAAAAASUVORK5CYII=',
      'base64',
    )
    const imagePath = join(dir, 'dot.png')
    const entryPath = join(dir, 'app.ts')
    const outputPath = join(dir, 'main.js')
    const assetsDir = join(dir, 'assets')
    await writeFile(imagePath, png)
    await writeFile(entryPath, "import image from './dot.png'\nexport default image\n")

    await bundle(resolve(entryPath), outputPath, { bundleAssetsDirectory: assetsDir })

    const files = await readdir(assetsDir)
    expect(files).toHaveLength(1)
    expect(files[0]?.startsWith('nitro_image_')).toBe(true)
    expect(files[0]?.endsWith('.png')).toBe(true)
    const bundledBytes = await readFile(join(assetsDir, files[0]!))
    expect(Buffer.compare(bundledBytes, png)).toBe(0)
  })
})

test('bundle-assets-dir does not write fonts or svg files', async () => {
  await withTempDir(async dir => {
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+yF9sAAAAASUVORK5CYII=',
      'base64',
    )
    const font = Buffer.from([0, 1, 2, 3])
    await writeFile(join(dir, 'dot.png'), png)
    await writeFile(join(dir, 'font.ttf'), font)
    await writeFile(join(dir, 'shape.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"></svg>')
    await writeFile(
      join(dir, 'app.ts'),
      "import image from './dot.png'\nimport font from './font.ttf'\nimport shape from './shape.svg'\nexport default [image, font, shape]\n",
    )

    await bundle(resolve(join(dir, 'app.ts')), join(dir, 'main.js'), { bundleAssetsDirectory: join(dir, 'assets') })

    const files = await readdir(join(dir, 'assets'))
    expect(files).toHaveLength(1)
    expect(files[0]?.endsWith('.png')).toBe(true)
  })
})
