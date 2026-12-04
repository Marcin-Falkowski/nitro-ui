import { expect, test } from 'bun:test'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { transform } from 'rolldown/utils'

const repoRoot = resolve(import.meta.dir, '../../..')
const cliTsconfig = resolve(repoRoot, 'packages/nitro-ui-cli/tsconfig.json')
const templateTsconfig = Bun.file(resolve(repoRoot, 'packages/create-nitro-ui/template/tsconfig.json'))

test('starter template tsconfig covers local Modules sources in a monorepo', async () => {
  const root = await mkdtemp(join(tmpdir(), 'nitro-template-monorepo-'))
  const app = join(root, 'apps', 'App')
  const moduleDir = join(app, 'Modules', 'Local', 'src')
  const moduleFile = join(moduleDir, 'index.tsx')
  try {
    await mkdir(moduleDir, { recursive: true })
    await writeFile(join(root, 'tsconfig.json'), JSON.stringify({ extends: '@tsconfig/node16/tsconfig.json' }, null, 2))
    const template = JSON.parse(await templateTsconfig.text())
    template.extends = cliTsconfig
    await writeFile(join(app, 'tsconfig.json'), JSON.stringify(template, null, 2))
    await writeFile(moduleFile, 'export function LocalComponent() { return <div /> }\n')

    const result = await transform(moduleFile, await Bun.file(moduleFile).text(), {
      jsx: { runtime: 'automatic', development: true, refresh: true },
      sourcemap: true,
    })

    expect(result.errors).toEqual([])
    expect(result.code.includes('LocalComponent')).toBe(true)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
