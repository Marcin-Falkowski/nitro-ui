import { beforeEach, expect, test } from 'bun:test'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, relative, resolve } from 'node:path'
import { bundle } from '../src/bundle'
import { splitStaticFramework } from '../src/staticFramework'

const g = globalThis as any
const dir = resolve(import.meta.dir, 'fixtures/runtimeOrder')
const entry = join(dir, 'app.ts')

beforeEach(() => {
  g.__order = []
  delete g.NitroExample
  delete g.__nitroUIFramework
  delete g.__registered
})

async function releaseCode(e: string) {
  const result = await bundle(e, undefined, { mode: 'production', platform: 'ios' })
  return result.output.filter((o) => o.type === 'chunk').map((o: any) => o.code).join('\n')
}

function run(code: string) {
  ;(0, eval)(code)
}

test('release IIFE: runtime evaluates before app modules imported ahead of the renderer', async () => {
  const code = await releaseCode(entry)
  run(code)
  console.log('IIFE order:', JSON.stringify(g.__order))
  expect(g.__order).toEqual(['runtime', 'sideEffect', 'renderer', 'entry'])
})

test('release IIFE: entry named and default exports stay on NitroExample', async () => {
  const code = await releaseCode(entry)
  run(code)
  console.log('IIFE exports:', JSON.stringify(g.NitroExample))
  expect(g.NitroExample?.answer).toBe(42)
  expect(g.NitroExample?.default).toBe('app-default')
})

test('release IIFE: entry without exports builds and runs in order', async () => {
  const code = await releaseCode(join(dir, 'noExports.ts'))
  run(code)
  console.log('noExports order:', JSON.stringify(g.__order))
  expect(g.__order).toEqual(['runtime', 'sideEffect', 'renderer', 'entry'])
  expect(g.__registered).toBe(2)
})

test('release IIFE: relative entry path behaves like the absolute one', async () => {
  const rel = relative(process.cwd(), entry)
  const code = await releaseCode(rel)
  run(code)
  console.log('relative entry', rel, 'order:', JSON.stringify(g.__order))
  expect(g.__order).toEqual(['runtime', 'sideEffect', 'renderer', 'entry'])
})

test('static framework: runtime evaluates before app modules imported ahead of the renderer', async () => {
  const split = await splitStaticFramework(entry, { mode: 'production', platform: 'ios' })
  run(split.framework)
  run(split.app)
  console.log('static framework order:', JSON.stringify(g.__order))
  console.log('static framework exports:', JSON.stringify(g.NitroExample))
  expect(g.__order).toEqual(['runtime', 'sideEffect', 'renderer', 'entry'])
  expect(g.NitroExample?.answer).toBe(42)
  expect(g.NitroExample?.default).toBe('app-default')
})

test('entry that cannot resolve nitro-ui-runtime still builds and runs', async () => {
  const tmp = await mkdtemp(join(tmpdir(), 'nitro-lonely-'))
  try {
    const lonely = join(tmp, 'lonely.ts')
    await writeFile(lonely, "(globalThis as any).__order.push('lonely')\nexport const x = 1\n")
    const code = await releaseCode(lonely)
    run(code)
    console.log('lonely order:', JSON.stringify(g.__order), 'exports:', JSON.stringify(g.NitroExample))
    expect(g.__order).toEqual(['lonely'])
    expect(g.NitroExample?.x).toBe(1)
  } finally {
    await rm(tmp, { recursive: true, force: true })
  }
})
