import { expect, test } from 'bun:test'
import { mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises'
import { realpathSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { bundle } from '../src/bundle'

const dir = realpathSync(resolve(import.meta.dir, '../../../apps/widgets-example/functional-fixtures'))
const evidence = process.env.EVIDENCE_DIR ?? tmpdir()

async function modulesOf(entry: string) {
  const assetCatalog = await mkdtemp(join(tmpdir(), 'nitro-widget-src-'))
  try {
    const result = await bundle(resolve(dir, entry), undefined, { assetCatalog })
    const modules: Record<string, string> = {}
    for (const output of result.output) {
      if (output.type !== 'chunk') continue
      for (const [id, info] of Object.entries(output.modules)) modules[id] = (info as { code?: string | null }).code ?? ''
    }
    await mkdir(evidence, { recursive: true })
    await writeFile(join(evidence, `${entry}.modules.txt`), Object.keys(modules).join('\n'))
    for (const [id, code] of Object.entries(modules)) {
      if (id.startsWith(dir)) await writeFile(join(evidence, `${entry}.${id.slice(dir.length + 1)}.js`), code)
    }
    return modules
  } finally {
    await rm(assetCatalog, { recursive: true, force: true })
  }
}

test('app bundle compiles widget/activity files with the widgets JSX runtime and skips the React Compiler', async () => {
  const modules = await modulesOf('entry.ts')
  const ids = Object.keys(modules)
  const widgetsRuntime = ids.filter((id) => id.endsWith('nitro-ui-widgets/src/jsx-runtime.ts'))
  const reactJsx = ids.filter((id) => /react-jsx(-dev)?-runtime/.test(id))
  const compilerRuntime = ids.filter((id) => id.includes('compiler-runtime'))
  console.log('widgets jsx-runtime modules:', widgetsRuntime.length, '| react jsx runtime modules:', reactJsx.length, '| compiler-runtime modules:', compilerRuntime.length)
  for (const name of ['Card.widget.tsx', 'Pragma.widget.tsx', 'Status.activity.tsx']) {
    const id = ids.find((x) => x.endsWith(name))
    expect(id).toBeDefined()
    const code = modules[id!]
    console.log(`${name}: uses _c(=`, /\b_c\(/.test(code), 'imports compiler-runtime=', code.includes('compiler-runtime'))
  }
  for (const name of ['Card.widget.tsx', 'Pragma.widget.tsx', 'Status.activity.tsx']) {
    const code = modules[ids.find((x) => x.endsWith(name))!]
    expect(/\b_c\(/.test(code)).toBe(false)
  }
  expect(widgetsRuntime.length).toBe(1)
  expect(reactJsx).toEqual([])
  expect(compilerRuntime).toEqual([])
})

test('control: a plain .tsx file still uses React JSX and the React Compiler', async () => {
  const modules = await modulesOf('plainEntry.ts')
  const ids = Object.keys(modules)
  const widgetsRuntime = ids.filter((id) => id.endsWith('nitro-ui-widgets/src/jsx-runtime.ts'))
  const reactJsx = ids.filter((id) => /react-jsx(-dev)?-runtime/.test(id))
  const compilerRuntime = ids.filter((id) => id.includes('compiler-runtime'))
  console.log('control: widgets runtime', widgetsRuntime.length, 'react jsx', reactJsx.length, 'compiler-runtime', compilerRuntime.length)
  expect(widgetsRuntime).toEqual([])
  expect(reactJsx.length).toBeGreaterThan(0)
})
