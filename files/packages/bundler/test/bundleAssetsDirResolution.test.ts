import { expect, test } from 'bun:test'
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { bundle } from '../src/bundle'

const png1x = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+yX3sAAAAASUVORK5CYII=', 'base64')
const png2x = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAQAAADYv8WvAAAAD0lEQVR42mNk+M8ABBgDAA2dAwdZdlIQAAAAAElFTkSuQmCC', 'base64')

async function withTempDir<T>(run: (dir: string) => Promise<T>): Promise<T> {
  const dir = await mkdtemp(join(tmpdir(), 'nitro-bundle-assets-resolution-'))
  try {
    return await run(dir)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

test('bitmap import bundles with bundle-assets-dir and writes one largest variant file', async () => {
  await withTempDir(async root => {
    await writeFile(join(root, 'package.json'), JSON.stringify({ name: 'fixture', version: '1.0.0', type: 'module' }))
    await mkdir(join(root, 'src', 'img'), { recursive: true })
    await writeFile(join(root, 'src', 'img', 'dot.png'), png1x)
    await writeFile(join(root, 'src', 'img', 'dot@2x.png'), png2x)
    await writeFile(join(root, 'src', 'app.tsx'), "import image from './img/dot.png'\nexport default image\n")

    const output = join(root, 'dist', 'main.js')
    const assetsDir = join(dirname(output), 'assets')
    await bundle(join(root, 'src', 'app.tsx'), output, { bundleAssetsDirectory: assetsDir })

    const files = await readdir(assetsDir)
    expect(files).toHaveLength(1)
    expect(files[0]?.endsWith('@2x.png')).toBe(true)
  })
})
