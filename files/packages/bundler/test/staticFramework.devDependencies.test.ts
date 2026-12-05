import { expect, test } from 'bun:test'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import type { BundleOptions } from '../src/bundle'
import { splitStaticFramework, staticFrameworkId } from '../src/staticFramework'

const options: BundleOptions = { mode: 'production', platform: 'android' }
const repoRoot = resolve(import.meta.dir, '..', '..')
const packagesRoot = resolve(repoRoot, 'packages')

async function linkWorkspacePackage(appNodeModules: string, name: string) {
  const target = join(packagesRoot, name.replace(/^nitro-ui-/, ''))
  await mkdir(dirname(join(appNodeModules, name)), { recursive: true })
  await symlink(target, join(appNodeModules, name), 'dir')
}

async function withFixture(devOnly: boolean, run: (entry: string) => Promise<void>) {
  const dir = await mkdtemp(join(tmpdir(), 'nitro-static-framework-devdeps-'))
  try {
    const src = join(dir, 'src')
    const nodeModules = join(dir, 'node_modules')
    await mkdir(src, { recursive: true })
    await mkdir(nodeModules, { recursive: true })
    await symlink(resolve(repoRoot, 'node_modules', 'react'), join(nodeModules, 'react'), 'dir')
    await linkWorkspacePackage(nodeModules, 'nitro-ui-renderer')
    await linkWorkspacePackage(nodeModules, 'nitro-ui-navigation')

    await writeFile(join(dir, 'package.json'), JSON.stringify({
      private: true,
      dependencies: {
        react: '19.3.0',
        'nitro-ui-renderer': 'workspace:*',
      },
      devDependencies: devOnly ? {
        'nitro-ui-navigation': 'workspace:*',
      } : {},
    }, null, 2))

    await writeFile(join(src, 'app.tsx'), "import { registerApp, Text } from 'nitro-ui-renderer'\nfunction App() { return <Text>ok</Text> }\nregisterApp(App)\n")
    await run(join(src, 'app.tsx'))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

async function installedId(entry: string) {
  const { framework } = await splitStaticFramework(entry, options)
  return /__nitroUIFramework = \{ id: \"([0-9a-f]{64})\"/.exec(framework)?.[1]
}

test('devDependencies do not affect static framework identity', async () => {
  let withoutDevInstalled: string | undefined
  let withoutDevComputed: string | undefined

  await withFixture(false, async (entry) => {
    withoutDevInstalled = await installedId(entry)
    withoutDevComputed = await staticFrameworkId(entry, options)
  })

  await withFixture(true, async (entry) => {
    expect(await installedId(entry)).toBe(withoutDevInstalled)
    expect(await staticFrameworkId(entry, options)).toBe(withoutDevComputed)
  })
})
