import { beforeEach, expect, test } from 'bun:test'
import { join, resolve } from 'node:path'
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

function run(code: string) {
  ;(0, eval)(code)
}

test('release IIFE: runtime evaluates before app modules imported ahead of the renderer', async () => {
  const result = await bundle(entry, undefined, { mode: 'production', platform: 'ios' })
  const code = result.output.filter((o) => o.type === 'chunk').map((o: any) => o.code).join('\n')
  run(code)
  console.log('IIFE order:', JSON.stringify(g.__order))
  expect(g.__order).toEqual(['runtime', 'sideEffect', 'renderer', 'entry'])
}, 60000)

test('static framework: runtime evaluates before app modules imported ahead of the renderer', async () => {
  const split = await splitStaticFramework(entry, { mode: 'production', platform: 'ios' })
  run(split.framework)
  run(split.app)
  console.log('static framework order:', JSON.stringify(g.__order))
  expect(g.__order).toEqual(['runtime', 'sideEffect', 'renderer', 'entry'])
}, 60000)
