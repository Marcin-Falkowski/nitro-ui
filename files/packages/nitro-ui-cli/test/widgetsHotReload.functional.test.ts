import { afterAll, beforeAll, expect, test } from 'bun:test'
import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import * as widgets from '../src/widgets'

const root = resolve(import.meta.dir, '../../../apps/widgets-example')
const bundlerDir = resolve(import.meta.dir, '../../bundler')
const evidence = process.env.EVIDENCE_DIR ?? '/tmp'
const port = 18181
const base = `http://localhost:${port}`
const weekPath = join(root, 'widgets/Week.widget.tsx')
let original = ''
let server: ReturnType<typeof Bun.spawn> | undefined
const messages: any[] = []
let socket: WebSocket | undefined

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
async function waitFor<T>(fn: () => Promise<T | undefined> | T | undefined, ms: number, what: string): Promise<T> {
  const end = Date.now() + ms
  while (Date.now() < end) {
    try { const v = await fn(); if (v !== undefined) return v } catch {}
    await sleep(250)
  }
  throw new Error(`timed out waiting for ${what}; messages so far: ${JSON.stringify(messages)}`)
}

beforeAll(async () => {
  await mkdir(evidence, { recursive: true })
  original = await readFile(weekPath, 'utf8')
  const fn = (widgets as any).widgetsDevServerArguments
  expect(typeof fn).toBe('function')
  const args: string[] = await fn(root)
  console.log('widgets args flags:', args.filter((a) => a.startsWith('--')).join(' '))
  await writeFile(join(evidence, 'widgets-args.json'), JSON.stringify(args, null, 2))
  expect(args).toContain('--widgets-entry')
  server = Bun.spawn([
    process.execPath, join(bundlerDir, 'src/dev.ts'), resolve(root, 'src/index.tsx'),
    '--ios-project', resolve(root, 'ios/NitroUI.xcodeproj'), '--ios-scheme', 'NitroUI',
    '--react-compiler', 'true', '--root', root, '--plugins', '[]', ...args,
  ], { cwd: root, env: { ...process.env, NITRO_DEV_SERVER_URL: base }, stdin: 'pipe', stdout: Bun.file(join(evidence, 'dev-server.stdout.log')), stderr: Bun.file(join(evidence, 'dev-server.stderr.log')) })
}, 120000)

afterAll(async () => {
  socket?.close()
  server?.kill()
  if (original) await writeFile(weekPath, original)
})

test('serves /widgets.js with the widgets bundle', async () => {
  const res = await waitFor(async () => { const r = await fetch(`${base}/widgets.js`); return r }, 90000, 'server to answer /widgets.js')
  const body = await res.text()
  await writeFile(join(evidence, 'widgets-v0.js'), body)
  console.log('/widgets.js status', res.status, 'cache-control', res.headers.get('cache-control'), 'length', body.length)
  expect(res.status).toBe(200)
  expect(res.headers.get('cache-control')).toBe('no-store')
  expect(body.length).toBeGreaterThan(1000)
}, 120000)

test('connect sends WidgetsUpdated v0; editing a widget sends v1 and serves the new bundle', async () => {
  socket = new WebSocket(`${base.replace('http', 'ws')}/hmr?platform=ios`)
  socket.onmessage = (e) => { try { messages.push(JSON.parse(String(e.data))) } catch { messages.push(String(e.data)) } }
  socket.onerror = (e) => console.log('ws error', String((e as any).message ?? e))
  await waitFor(() => messages.find((m) => m?.type === 'WidgetsUpdated') ?? undefined, 90000, 'WidgetsUpdated on connect')
  console.log('on connect:', JSON.stringify(messages.map((m) => m?.type === 'WidgetsUpdated' ? m : m?.type)))
  expect(messages[0]?.type).toBe('Connected')
  expect(messages.find((m) => m?.type === 'WidgetsUpdated')).toEqual({ type: 'WidgetsUpdated', version: 0 })

  await sleep(500)
  await appendFile(weekPath, `\n;(globalThis as any).__nitroProbe = 'PROBE_HOT_RELOAD_ONE'\n`)
  const update = await waitFor(() => messages.find((m) => m?.type === 'WidgetsUpdated' && m.version === 1) ?? undefined, 30000, 'WidgetsUpdated v1 after edit')
  console.log('after edit:', JSON.stringify(update))
  const res = await fetch(`${base}/widgets.js?version=1`)
  const body = await res.text()
  await writeFile(join(evidence, 'widgets-v1.js'), body)
  console.log('/widgets.js after edit status', res.status, 'contains probe', body.includes('PROBE_HOT_RELOAD_ONE'))
  expect(res.status).toBe(200)
  expect(body.includes('PROBE_HOT_RELOAD_ONE')).toBe(true)

  // Edge: a broken edit must not announce an update. Record what /widgets.js serves afterwards.
  const before = messages.length
  await appendFile(weekPath, `\nconst broken = (\n`)
  await sleep(5000)
  const extra = messages.slice(before).filter((m) => m?.type === 'WidgetsUpdated')
  const after = await fetch(`${base}/widgets.js`)
  const afterBody = await after.text()
  console.log('after broken edit: WidgetsUpdated sent', extra.length, '| /widgets.js status', after.status, afterBody.slice(0, 80).replace(/\n/g, ' '))
  expect(extra.length).toBe(0)
}, 180000)
