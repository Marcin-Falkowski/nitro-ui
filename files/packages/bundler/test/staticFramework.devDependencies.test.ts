import { expect, test } from 'bun:test'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import type { BundleOptions } from '../src/bundle'
import { splitStaticFramework, staticFrameworkId } from '../src/staticFramework'

const options: BundleOptions = { mode: 'production', platform: 'android' }
const rootPackage = JSON.parse(await readFile(resolve(import.meta.dir, '../../package.json'), 'utf8'))
const rendererVersion = rootPackage.workspaces.includes('packages/*') ? 'workspace:*' : 'workspace:*'

async function withFixture(devOnly: boolean, run: (entry: string, dir: string) => Promise<void>) {
  const dir = await mkdtemp(join(tmpdir(), 'nitro-static-framework-devdeps-'))
  try {
    await mkdir(join(dir, 'src'), { recursive: true })
    const pkg = {
      private: true,
      dependencies: {
        react: '19.3.0',
        'nitro-ui-renderer': 'workspace:*',
      } as Record<string, string>,
      devDependencies: devOnly ? { 'nitro-ui-navigation': 'workspace:*' } : {},
    }
    await writeFile(join(dir, 'package.json'), JSON.stringify(pkg, null, 2))
    await writeFile(join(dir, 'src', 'app.tsx'), "import { registerApp, Text } from 'nitro-ui-renderer'\nfunction App() { return <Text>ok</Text> }\nregisterApp(App)\n")
    await run(join(dir, 'src', 'app.tsx'), dir)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

async function installedId(entry: string) {
  const { framework } = await splitStaticFramework(entry, options)
  return /__nitroUIFramework = \{ id: \"([0-9a-f]{64})\"/.exec(framework)?.[1]
}

test('devDependencies do not affect static framework identity', async () => {
  let baseInstalled: string | undefined
  let baseComputed: string
  await withFixture(false, async (entry) => {
    baseInstalled = await installedId(entry)
    baseComputed = await staticFrameworkId(entry, options)
  })

  await withFixture(true, async (entry) => {
    expect(await installedId(entry)).toBe(baseInstalled)
    expect(await staticFrameworkId(entry, options)).toBe(baseComputed!)
  })
})
