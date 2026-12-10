import { afterAll, beforeAll, expect, test } from 'bun:test'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { widgetsDevServerArguments } from '../src/widgets'

const repo = resolve(import.meta.dir, '../../..')
const root = join(repo, 'apps/widgets-example')
const port = 18381
const base = `http://localhost:${port}`
const evidence = process.env.EVIDENCE_DIR ?? '/tmp'
const weekPath = join(root, 'widgets/Week.widget.tsx')
const marker = 'HOT_PROBE_MARKER_7731'
let server: any
let log = ''
let args: string[] = []
const messages: any[] = []
let socket: WebSocket | undefined
let original = ''
let countBeforeEdit = 0

async function drain(stream: ReadableStream<Uint8Array>) {
  const reader = stream.getReader()
  const decoder = new TextDecoder()
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    log += decoder.decode(value)
  }
}

async function waitFor<T>(fn: () => Promise<T | undefined> | T | undefined, ms: number, label: string): Promise<T> {
  const deadline = Date.now() + ms
  while (Date.now() < deadline) {
    try {
      const value = await fn()
      if (value !== undefined) return value
    } catch {}
    await Bun.sleep(250)
  }
  throw new Error(`timed out waiting for ${label}`)
}

beforeAll(async () => {
  original = await readFile(weekPath, 'utf8')
  args = await widgetsDevServerArguments(root)
  console.log('[probe] widget args:', args.map((a) => (a.length > 90 ? a.slice(0, 90) + '...' : a)).join(' '))
  server = Bun.spawn([
    process.execPath, join(repo, 'packages/bundler/src/dev.ts'), join(root, 'src/index.tsx'),
    '--ios-project', join(root, 'ios/NitroUI.xcodeproj'), '--ios-scheme', 'NitroUI',
    '--react-compiler', 'true', '--root', root, '--plugins', '[]', ...args,
  ], { cwd: root, env: { ...process.env, NITRO_DEV_SERVER_URL: base, NO_COLOR: '1' }, stdin: 'ignore', stdout: 'pipe', stderr: 'pipe' })
  void drain(server.stdout)
  void drain(server.stderr)
  await waitFor(async () => ((await fetch(`${base}/client.js`)).ok ? true : undefined), 90_000, 'dev server')
}, 120_000)

afterAll(async () => {
  socket?.close()
  await writeFile(weekPath, original)
  server?.kill('SIGTERM')
  await Promise.race([server?.exited, Bun.sleep(5000)])
  server?.kill('SIGKILL')
  await mkdir(evidence, { recursive: true })
  await writeFile(join(evidence, 'dev-server.log'), log)
}, 30_000)

test('serves the widgets bundle built at startup', async () => {
  expect(args).toContain('--widgets-entry')
  const response = await waitFor(async () => {
    const r = await fetch(`${base}/widgets.js`)
    return r.status === 200 ? r : undefined
  }, 60_000, '/widgets.js 200').catch(async () => fetch(`${base}/widgets.js`))
  const code = await response.text()
  console.log(`[probe] GET /widgets.js -> ${response.status}, ${code.length} bytes, cache-control=${response.headers.get('cache-control')}`)
  expect(response.status).toBe(200)
  expect(code.length).toBeGreaterThan(1000)
  expect(code.includes(marker)).toBe(false)
  expect(response.headers.get('cache-control')).toBe('no-store')
}, 90_000)

test('a connecting app receives WidgetsUpdated version 0', async () => {
  socket = new WebSocket(`${base.replace(/^http/, 'ws')}/hmr?platform=ios`)
  socket.addEventListener('message', (event) => {
    try { messages.push(JSON.parse(String(event.data))) } catch { messages.push(String(event.data)) }
  })
  socket.addEventListener('error', () => console.log('[probe] websocket error'))
  const first = await waitFor(() => messages.find((m) => m?.type === 'WidgetsUpdated'), 120_000, 'WidgetsUpdated on connect')
  console.log('[probe] on connect:', JSON.stringify(messages))
  expect(first).toEqual({ type: 'WidgetsUpdated', version: 0 })
}, 150_000)

test('saving a widget file rebuilds /widgets.js', async () => {
  countBeforeEdit = messages.length
  await writeFile(weekPath, `${original}\n;(globalThis as any).__hotProbe = '${marker}'\n`)
  const started = Date.now()
  await waitFor(async () => ((await (await fetch(`${base}/widgets.js`)).text()).includes(marker) ? true : undefined), 60_000, 'rebuilt /widgets.js')
  console.log(`[probe] rebuilt bundle contains marker after ${Date.now() - started}ms`)
}, 90_000)

test('the rebuild broadcasts exactly one WidgetsUpdated version 1', async () => {
  await waitFor(() => messages.slice(countBeforeEdit).find((m) => m?.type === 'WidgetsUpdated'), 30_000, 'broadcast after edit').catch(() => undefined)
  await Bun.sleep(2000)
  const after = messages.slice(countBeforeEdit).filter((m) => m?.type === 'WidgetsUpdated')
  console.log('[probe] after edit:', JSON.stringify(after))
  expect(after).toEqual([{ type: 'WidgetsUpdated', version: 1 }])
}, 60_000)
