import { expect, test } from 'bun:test'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { build, type Plugin } from 'rolldown'
import { buildOptions } from '../src/buildOptions'

const root = resolve(import.meta.dir, '../../../apps/widgets-example/widgets/__probe__')
const entry = join(root, 'entry.tsx')

type Info = { imported: string[]; code: string }

async function collect(): Promise<Map<string, Info>> {
  const assetCatalog = await mkdtemp(join(tmpdir(), 'probe-assets-'))
  const infos = new Map<string, Info>()
  const capture: Plugin = {
    name: 'probe-capture',
    generateBundle() {
      for (const id of this.getModuleIds()) {
        const info = this.getModuleInfo(id)
        if (info === null || info === undefined) continue
        infos.set(id, { imported: [...(info.importedIds ?? [])], code: info.code ?? '' })
      }
    },
  }
  try {
    const input = buildOptions(entry, { platform: 'ios', assetCatalog: assetCatalog, target: 'app' })
    await build({ ...input, plugins: [input.plugins, capture], write: false, output: { format: 'iife', name: 'Probe' } })
  } finally {
    await rm(assetCatalog, { recursive: true, force: true })
  }
  return infos
}

const infos = await collect()
const evidence = process.env.EVIDENCE_DIR ?? tmpdir()
await mkdir(evidence, { recursive: true })

function find(suffix: string): Info {
  const key = [...infos.keys()].find((id) => id.split('?')[0]!.endsWith(suffix))
  if (key === undefined) throw new Error(`module ${suffix} not in bundle`)
  return infos.get(key)!
}

const widgetsRuntime = /nitro-ui-(widgets|swiftui)[\\/].*jsx-runtime/
const reactRuntime = /react[\\/]jsx(-dev)?-runtime/
const compilerRuntime = /compiler-runtime/

function summary(name: string, info: Info) {
  const runtimes = info.imported.filter((id) => /jsx|compiler-runtime/.test(id)).map((id) => id.replace(/^.*node_modules[\\/]/, 'node_modules/').replace(/^.*packages[\\/]/, 'packages/'))
  const line = `${name}: runtime imports = ${JSON.stringify(runtimes)}`
  console.log(line)
  return line
}

const lines: string[] = []
for (const name of ['Card.widget.tsx', 'Badge.tsx', 'Hello.tsx']) {
  const info = find(name)
  lines.push(summary(name, info))
  await writeFile(join(evidence, `${name}.code.txt`), `${info.imported.join('\n')}\n----\n${info.code}`)
}
await writeFile(join(evidence, 'summary.txt'), lines.join('\n') + '\n')

test('control: plain app component uses the React JSX runtime', () => {
  const info = find('Hello.tsx')
  expect(info.imported.some((id) => reactRuntime.test(id))).toBe(true)
})

test('pragma-less Card.widget.tsx compiles with the widgets JSX runtime and no React Compiler', () => {
  const info = find('Card.widget.tsx')
  expect(info.imported.some((id) => widgetsRuntime.test(id))).toBe(true)
  expect(info.imported.filter((id) => reactRuntime.test(id))).toEqual([])
  expect(info.imported.filter((id) => compilerRuntime.test(id))).toEqual([])
})

test('Badge.tsx helper imported by a widget compiles with the widgets JSX runtime, as in the extension bundle', () => {
  const info = find('Badge.tsx')
  expect(info.imported.filter((id) => reactRuntime.test(id))).toEqual([])
  expect(info.imported.some((id) => widgetsRuntime.test(id))).toBe(true)
})

test('Badge.tsx helper imported by a widget skips the React Compiler', () => {
  const info = find('Badge.tsx')
  expect(info.imported.filter((id) => compilerRuntime.test(id))).toEqual([])
})
