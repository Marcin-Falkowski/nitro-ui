import { expect, test } from 'bun:test'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { bundle } from '../src/bundle'

const repoRoot = resolve(import.meta.dir, '../../..')
const templateDir = resolve(repoRoot, 'packages/create-nitro-ui/template')

async function copyDir(src: string, dest: string): Promise<void> {
  await mkdir(dest, { recursive: true })
  for (const entry of new Bun.Glob('**/*').scanSync({ cwd: src, onlyFiles: false, dot: true })) {
    const from = join(src, entry)
    const to = join(dest, entry)
    const stat = await Bun.file(from).stat()
    if (stat.isDirectory()) {
      await mkdir(to, { recursive: true })
    } else {
      await mkdir(dirname(to), { recursive: true })
      await Bun.write(to, Bun.file(from))
    }
  }
}

async function makeFixture() {
  const root = await mkdtemp(join(tmpdir(), 'nitro-template-monorepo-'))
  const monorepo = join(root, 'repro')
  const app = join(monorepo, 'apps', 'App')
  await mkdir(app, { recursive: true })
  await copyDir(templateDir, app)

  await writeFile(join(monorepo, 'package.json'), JSON.stringify({ name: 'repro-root', private: true }, null, 2))
  await writeFile(join(monorepo, 'tsconfig.json'), JSON.stringify({ extends: '@tsconfig/node16/tsconfig.json' }, null, 2))

  const tsconfigPath = join(app, 'tsconfig.json')
  const tsconfig = JSON.parse(await readFile(tsconfigPath, 'utf8'))
  tsconfig.extends = resolve(repoRoot, 'packages/nitro-ui-cli/tsconfig.json')
  await writeFile(tsconfigPath, JSON.stringify(tsconfig, null, 2))

  await writeFile(join(app, 'app.json'), JSON.stringify({ name: 'App', modules: ['Modules/*'] }, null, 2))
  await mkdir(join(app, 'Modules', 'Local', 'src'), { recursive: true })
  await writeFile(join(app, 'Modules', 'Local', 'package.json'), JSON.stringify({ name: 'Local', private: true, type: 'module', main: './src/index.tsx' }, null, 2))
  await writeFile(join(app, 'Modules', 'Local', 'src', 'index.tsx'), 'export function LocalComponent() { return null }\n')

  const appSource = join(app, 'src', 'App.tsx')
  const original = await readFile(appSource, 'utf8')
  await writeFile(appSource, "import { LocalComponent } from '../Modules/Local/src'\n" + original.replace('export function App() {', 'export function App() {\n  void LocalComponent'))

  return { root, app }
}

test('starter template tsconfig covers local Modules sources in a monorepo', async () => {
  const fixture = await makeFixture()
  const entry = join(fixture.app, 'src', 'index.tsx')
  const out = join(fixture.app, 'out.js')
  const assets = join(fixture.app, '.assets')
  try {
    await bundle(entry, out, { assetCatalog: assets })
    expect(await Bun.file(out).exists()).toBe(true)
  } finally {
    await rm(fixture.root, { recursive: true, force: true })
  }
})
