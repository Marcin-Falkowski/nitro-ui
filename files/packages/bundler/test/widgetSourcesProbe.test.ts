import { beforeAll, expect, test } from 'bun:test'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { build, type Plugin } from 'rolldown'
import { buildOptions } from '../src/buildOptions'

const root = resolve(import.meta.dir, '../../../apps/widgets-example/widgets/__probe__')
const entry = join(root, 'entry.tsx')
const evidence = process.env.EVIDENCE_DIR ?? tmpdir()

const imports = new Map<string, string[]>()

beforeAll(async () => {
  await mkdir(evidence, { recursive: true })
  const assetCatalog = await mkdtemp(join(tmpdir(), 'probe-assets-'))
  const capture: Plugin = {
    name: 'probe-capture',
    generateBundle() {
      for (const id of this.getModuleIds()) {
        const info = this.getModuleInfo(id)
        if (info === null || info === undefined) continue
        imports.set(id, [...(info.importedIds ?? [])])
      }
    },
  }
  try {
    const input = buildOptions(entry, { platform: 'ios', assetCatalog: assetCatalog, target: 'app' })
    const plugins = [...(input.plugins as unknown[]), capture] as InputPlugins
    await build({ ...input, plugins: plugins, write: false, output: { format: 'iife', name: 'Probe' } })
  } catch (error) {
    console.log('BUILD ERROR:', String(error).slice(0, 2000))
    throw error
  } finally {
    await rm(assetCatalog, { recursive: true, force: true })
  }
  const lines: string[] = []
  for (const name of ['Card.widget.tsx', 'Badge.tsx', 'Hello.tsx']) {
    const list = find(name).filter((id) => /jsx|compiler-runtime/.test(id)).map((id) => id.replace(/^.*node_modules[\\/]/, 'node_modules/').replace(/^.*packages[\\/]/, 'packages/'))
    const line = `${name}: runtime imports = ${JSON.stringify(list)}`
    console.log(line)
    lines.push(line)
  }
  await writeFile(join(evidence, 'summary.txt'), lines.join('\n') + '\n')
}, 120000)

type InputPlugins = Parameters<typeof build>[0]['plugins']

function find(suffix: string): string[] {
  const key = [...imports.keys()].find((id) => (id.split('?')[0] ?? '').endsWith(`/${suffix}`))
  if (key === undefined) throw new Error(`module ${suffix} not in bundle`)
  return imports.get(key) ?? []
}

const widgetsRuntime = /nitro-ui-widgets[\\/].*jsx-runtime/
const reactRuntime = /react[\\/]jsx(-dev)?-runtime/
const compilerRuntime = /compiler-runtime/

test('control: plain app component uses the React JSX runtime', () => {
  expect(find('Hello.tsx').some((id) => reactRuntime.test(id))).toBe(true)
})

test('pragma-less Card.widget.tsx uses the widgets JSX runtime', () => {
  const ids = find('Card.widget.tsx')
  expect(ids.some((id) => widgetsRuntime.test(id))).toBe(true)
  expect(ids.filter((id) => reactRuntime.test(id))).toEqual([])
})

test('pragma-less Card.widget.tsx skips the React Compiler', () => {
  expect(find('Card.widget.tsx').filter((id) => compilerRuntime.test(id))).toEqual([])
})

test('Badge.tsx helper imported by a widget uses the widgets JSX runtime, as in the extension bundle', () => {
  const ids = find('Badge.tsx')
  expect(ids.filter((id) => reactRuntime.test(id))).toEqual([])
  expect(ids.some((id) => widgetsRuntime.test(id))).toBe(true)
})

test('Badge.tsx helper imported by a widget skips the React Compiler', () => {
  expect(find('Badge.tsx').filter((id) => compilerRuntime.test(id))).toEqual([])
})
