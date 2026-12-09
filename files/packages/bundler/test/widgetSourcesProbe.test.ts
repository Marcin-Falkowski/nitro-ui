import { expect, test } from 'bun:test'
import { appendFile, mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { build } from 'rolldown'
import { buildOptions } from '../src/buildOptions'

const probe = resolve(import.meta.dir, '../../../apps/widgets-example/probe')
const evidence = process.env.EVIDENCE_DIR ?? tmpdir()

const widgetsRuntime = /nitro-ui-(widgets|swiftui)[\s\S]*jsx-(dev-)?runtime/
const reactRuntime = /react\/(cjs\/react-)?jsx-(dev-)?runtime|react-jsx-(dev-)?runtime/
const compilerRuntime = /compiler-runtime/

async function buildProbe() {
  const assetCatalog = await mkdtemp(join(tmpdir(), 'nitro-probe-'))
  try {
    const input = buildOptions(join(probe, 'app.ts'), { mode: 'development', platform: 'ios', assetCatalog })
    const result = await build({ ...input, write: false, output: { format: 'esm', preserveModules: true } })
    const byFile = new Map<string, { imports: string[]; head: string }>()
    for (const out of result.output) {
      if (out.type !== 'chunk' || out.facadeModuleId == null) continue
      const head = out.code.split('\n').filter((l) => /^\s*(import|export)\b/.test(l) || l.includes('jsx')).slice(0, 20).join('\n')
      byFile.set(out.facadeModuleId, { imports: [...out.imports, ...out.dynamicImports], head })
    }
    await mkdir(evidence, { recursive: true })
    return byFile
  } finally {
    await rm(assetCatalog, { recursive: true, force: true })
  }
}

const built = buildProbe()

async function chunk(file: string) {
  const byFile = await built
  for (const [id, info] of byFile) {
    if (id.endsWith(`/probe/${file}`)) {
      await appendFile(join(evidence, 'probe-imports.txt'), `== ${file}\nimports: ${info.imports.join(' | ')}\n${info.head}\n\n`)
      console.log(`${file} imports: ${info.imports.filter((i) => /runtime/.test(i)).join(' | ')}`)
      return info.imports
    }
  }
  throw new Error(`No chunk for ${file}. Facades: ${[...byFile.keys()].filter((k) => k.includes('probe')).join(', ')}`)
}

test('control: a React component in the app uses React JSX runtime and the React Compiler', async () => {
  const imports = await chunk('Hello.tsx')
  expect(imports.some((i) => reactRuntime.test(i))).toBe(true)
  expect(imports.some((i) => compilerRuntime.test(i))).toBe(true)
})

test('*.widget.tsx without a pragma compiles with the widgets JSX runtime and skips the React Compiler', async () => {
  const imports = await chunk('Probe.widget.tsx')
  expect(imports.some((i) => widgetsRuntime.test(i))).toBe(true)
  expect(imports.some((i) => reactRuntime.test(i))).toBe(false)
  expect(imports.some((i) => compilerRuntime.test(i))).toBe(false)
})

test('edge: a plain .tsx helper imported by a widget file compiles with the widgets JSX runtime', async () => {
  const imports = await chunk('Badge.tsx')
  expect(imports.some((i) => reactRuntime.test(i))).toBe(false)
  expect(imports.some((i) => widgetsRuntime.test(i))).toBe(true)
})
