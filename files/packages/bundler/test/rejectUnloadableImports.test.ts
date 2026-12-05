import { expect, test } from 'bun:test'
import { mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawn } from 'bun'
import { hermescPath } from 'nitro-hermes'
import { bundle } from '../src/bundle'

async function withTempProject(run: (root: string) => Promise<void>) {
  const root = await mkdtemp(join(tmpdir(), 'nitro-reject-imports-'))
  try {
    await run(root)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}

test('bundle rewrites unloadable dynamic imports but preserves literal relative dynamic imports', async () => {
  await withTempProject(async root => {
    await writeFile(join(root, 'package.json'), JSON.stringify({ name: 'fixture', type: 'module' }))
    await writeFile(join(root, 'lazyValue.ts'), 'export const value = 42\n')
    await writeFile(join(root, 'entry.ts'), [
      "const name = 'node:worker_threads'",
      'export function runtimeChosen() { return import(name) }',
      "export function literalRelative() { return import('./lazyValue') }",
      "export function literalBuiltin() { return import('node:fs') }",
      '',
    ].join('\n'))

    const result = await bundle(join(root, 'entry.ts'))
    const chunk = result.output.find(output => output.type === 'chunk')
    expect(chunk).toBeDefined()
    if (!chunk || chunk.type !== 'chunk') throw new Error('missing chunk')

    expect(chunk.code).toContain('Promise.reject(new Error("Cannot find module \'" + String(name)')
    expect(chunk.code).toContain('import("./lazyValue")')
    expect(chunk.code).toContain("Cannot find module 'node:fs'. Node modules are not available in NitroUI.")

    const jsFile = join(root, 'bundle.js')
    await writeFile(jsFile, chunk.code)
    const compiler = spawn([hermescPath, '-emit-binary', '-out', join(root, 'bundle.hbc'), jsFile], { stdout: 'pipe', stderr: 'pipe' })
    const stderr = await new Response(compiler.stderr).text()
    expect(await compiler.exited).toBe(0)
    expect(stderr).toBe('')
  })
})

test('bundle still fails unresolved static imports', async () => {
  await withTempProject(async root => {
    await writeFile(join(root, 'package.json'), JSON.stringify({ name: 'fixture', type: 'module' }))
    await writeFile(join(root, 'entry.ts'), "import missing from 'definitely-missing-package'\nconsole.log(missing)\n")
    await expect(bundle(join(root, 'entry.ts'))).rejects.toThrow(/definitely-missing-package|UNRESOLVED_IMPORT|Could not resolve/)
  })
})
