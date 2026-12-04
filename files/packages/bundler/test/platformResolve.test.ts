import { expect, test } from 'bun:test'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { bundle } from '../src/bundle'

async function write(path: string, content: string) {
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, content)
}

async function bundleOutput(entry: string, platform?: 'ios' | 'android') {
  const assetCatalog = await mkdtemp(join(tmpdir(), 'nitro-bundle-assets-'))
  try {
    const result = await bundle(entry, platform, { assetCatalog })
    return result.output
      .filter((output): output is Extract<(typeof result.output)[number], { type: 'chunk' }> => output.type === 'chunk')
      .map(output => output.code)
      .join('\n')
  } finally {
    await rm(assetCatalog, { recursive: true, force: true })
  }
}

test('platform resolution prefers shared tsx over platform ts and applies to folder index and package main', async () => {
  const root = await mkdtemp(join(tmpdir(), 'nitro-platform-resolve-'))
  try {
    const entry = join(root, 'app.ts')
    await write(entry, [
      "import chosen from './feature'",
      "import folder from './folder'",
      "import pkg from 'fixture-pkg'",
      'console.log(chosen, folder, pkg)',
    ].join('\n'))

    await write(join(root, 'feature.tsx'), "export default 'shared-tsx'")
    await write(join(root, 'feature.ios.ts'), "export default 'ios-ts'")
    await write(join(root, 'feature.android.ts'), "export default 'android-ts'")

    await write(join(root, 'folder', 'index.ts'), "export default 'folder-shared'")
    await write(join(root, 'folder', 'index.ios.tsx'), "export default 'folder-ios-tsx'")

    await write(join(root, 'node_modules', 'fixture-pkg', 'package.json'), JSON.stringify({ name: 'fixture-pkg', main: 'main' }))
    await write(join(root, 'node_modules', 'fixture-pkg', 'main.ts'), "export default 'pkg-shared'")
    await write(join(root, 'node_modules', 'fixture-pkg', 'main.ios.ts'), "export default 'pkg-ios'")

    const iosCode = await bundleOutput(entry, 'ios')
    expect(iosCode).toContain('shared-tsx')
    expect(iosCode).toContain('folder-ios-tsx')
    expect(iosCode).toContain('pkg-ios')
    expect(iosCode).not.toContain('ios-ts')

    const androidCode = await bundleOutput(entry, 'android')
    expect(androidCode).toContain('shared-tsx')
    expect(androidCode).toContain('folder-shared')
    expect(androidCode).toContain('pkg-shared')
    expect(androidCode).not.toContain('android-ts')

    const sharedCode = await bundleOutput(entry)
    expect(sharedCode).toContain('shared-tsx')
    expect(sharedCode).toContain('folder-shared')
    expect(sharedCode).toContain('pkg-shared')
    expect(sharedCode).not.toContain('pkg-ios')
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('explicit extensions stay exact and do not switch to platform files', async () => {
  const root = await mkdtemp(join(tmpdir(), 'nitro-platform-exact-'))
  try {
    const entry = join(root, 'app.ts')
    await write(entry, [
      "import chosen from './exact.ts'",
      'console.log(chosen)',
    ].join('\n'))
    await write(join(root, 'exact.ts'), "export default 'exact-shared'")
    await write(join(root, 'exact.ios.ts'), "export default 'exact-ios'")

    const iosCode = await bundleOutput(entry, 'ios')
    expect(iosCode).toContain('exact-shared')
    expect(iosCode).not.toContain('exact-ios')
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
