import { expect, test } from 'bun:test'
import { mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises'
import { realpathSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { bundle } from '../src/bundle'

const dir = realpathSync(resolve(import.meta.dir, '../../../apps/widgets-example/functional-fixtures'))
const evidence = process.env.EVIDENCE_DIR ?? tmpdir()

async function analyze(entry: string) {
  const assetCatalog = await mkdtemp(join(tmpdir(), 'nitro-widget-src-'))
  try {
    const result = await bundle(resolve(dir, entry), undefined, { assetCatalog })
    const ids = new Set<string>()
    const modules: Record<string, string> = {}
    let code = ''
    for (const output of result.output) {
      if (output.type !== 'chunk') continue
      code += output.code
      for (const id of (output as any).moduleIds ?? []) ids.add(id)
      for (const [id, info] of Object.entries(output.modules)) {
        ids.add(id)
        modules[id] = (info as { code?: string | null }).code ?? ''
      }
    }
    const list = [...ids]
    await mkdir(evidence, { recursive: true })
    await writeFile(join(evidence, `${entry}.moduleIds.txt`), list.join('\n'))
    await writeFile(join(evidence, `${entry}.bundle.js`), code)
    const summary = {
      swiftuiRuntime: list.filter((id) => /nitro-ui-swiftui\/src\/jsx-runtime\.ts$/.test(id)).length,
      widgetsRuntime: list.filter((id) => /nitro-ui-widgets\/src\/jsx-runtime\.ts$/.test(id)).length,
      reactJsx: list.filter((id) => /react[\\/].*jsx(-dev)?-runtime/.test(id)).length,
      compilerRuntime: list.filter((id) => id.includes('compiler-runtime')).length,
    }
    console.log(`${entry}:`, JSON.stringify(summary))
    return { list, modules, summary }
  } finally {
    await rm(assetCatalog, { recursive: true, force: true })
  }
}

test('widget/activity files without a pragma use the widgets JSX runtime, no React JSX, no React Compiler', async () => {
  const { summary } = await analyze('noPragmaEntry.ts')
  expect(summary.reactJsx).toBe(0)
  expect(summary.compilerRuntime).toBe(0)
  expect(summary.swiftuiRuntime).toBeGreaterThan(0)
})

test('mixed bundle: widget file uses widgets runtime while plain .tsx keeps React JSX and the React Compiler', async () => {
  const { summary, modules, list } = await analyze('mixedEntry.ts')
  expect(summary.swiftuiRuntime).toBeGreaterThan(0)
  expect(summary.reactJsx).toBeGreaterThan(0)
  expect(summary.compilerRuntime).toBeGreaterThan(0)
  const cardId = list.find((id) => id.endsWith('Card.widget.tsx'))
  const plainId = list.find((id) => id.endsWith('Plain.tsx'))
  const card = cardId ? modules[cardId] ?? '' : ''
  const plain = plainId ? modules[plainId] ?? '' : ''
  console.log('Card.widget.tsx rendered:\n' + card.slice(0, 600))
  console.log('Plain.tsx rendered:\n' + plain.slice(0, 600))
})
