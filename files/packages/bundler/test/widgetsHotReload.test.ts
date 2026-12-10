import { expect, test } from 'bun:test'
import { spawn } from 'bun'
import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

const repo = resolve(import.meta.dir, '../../..')
const app = join(repo, 'apps/widgets-example')
const probe = join(app, 'hotprobe')
const evidence = process.env.EVIDENCE_DIR ?? '/tmp'
const port = 18931
const base = `http://localhost:${port}`

async function waitFor<T>(fn: () => Promise<T | undefined>, ms: number, label: string): Promise<T> {
  const end = Date.now() + ms
  let lastError: unknown
  while (Date.now() < end) {
    try {
      const v = await fn()
      if (v !== undefined) return v
    } catch (error) {
      lastError = error
    }
    await Bun.sleep(200)
  }
  throw new Error(`Timed out waiting for ${label}; last error: ${String(lastError)}`)
}

const source = (marker: string) => `import { Text } from 'nitro-ui-widgets'\n\nexport default function Probe() {\n  return <Text>${marker}</Text>\n}\n`

test('dev server serves /widgets.js and pushes WidgetsUpdated when a widget changes', async () => {
  await mkdir(evidence, { recursive: true })
  const widgetFile = join(probe, 'widgets/Probe.widget.tsx')
  await writeFile(widgetFile, source('MARKER_V1'))
  const server = spawn([
    'bun', join(repo, 'packages/bundler/src/dev.ts'), join(probe, 'app.ts'),
    '--ios-project', 'X.xcodeproj', '--ios-scheme', 'X', '--react-compiler', 'false', '--root', app, '--plugins', '[]',
    '--widgets-entry', join(probe, 'widgetsEntry.ts'), '--widgets-directory', join(probe, 'widgets'),
    '--widgets-options', JSON.stringify({ target: 'widget', platform: 'ios', reactCompiler: false, jsxImportSource: 'nitro-ui-widgets' }),
  ], {
    cwd: app,
    env: { ...process.env, NITRO_DEV_SERVER_URL: base },
    stdin: 'ignore',
    stdout: Bun.file(join(evidence, 'dev-server.out.log')),
    stderr: Bun.file(join(evidence, 'dev-server.err.log')),
  })
  let ws: WebSocket | undefined
  try {
    let lastStatus = 0
    const v1 = await waitFor(async () => {
      const r = await fetch(base + '/widgets.js')
      lastStatus = r.status
      const t = await r.text()
      return r.status === 200 ? t : undefined
    }, 60000, '/widgets.js 200').catch((e) => { throw new Error(`${e.message}; last status ${lastStatus}`) })
    await writeFile(join(evidence, 'widgets-v1.js'), v1)
    console.log('/widgets.js v1 bytes:', v1.length, 'has MARKER_V1:', v1.includes('MARKER_V1'))
    expect(v1).toContain('MARKER_V1')

    const messages: any[] = []
    ws = new WebSocket(`ws://localhost:${port}/hmr?platform=ios`)
    ws.onmessage = (event) => { messages.push(JSON.parse(String(event.data))) }
    await waitFor(async () => (messages.some((m) => m.type === 'WidgetsUpdated') ? true : undefined), 60000, 'initial WidgetsUpdated')
    console.log('messages after connect:', JSON.stringify(messages))
    expect(messages[0]?.type).toBe('Connected')
    expect(messages.find((m) => m.type === 'WidgetsUpdated')).toEqual({ type: 'WidgetsUpdated', version: 0 })

    await Bun.sleep(1000)
    await writeFile(widgetFile, source('MARKER_V2'))
    await waitFor(async () => (messages.some((m) => m.type === 'WidgetsUpdated' && m.version === 1) ? true : undefined), 30000, 'WidgetsUpdated version 1')
    console.log('messages after edit:', JSON.stringify(messages))
    const v2 = await (await fetch(base + '/widgets.js')).text()
    await writeFile(join(evidence, 'widgets-v2.js'), v2)
    console.log('/widgets.js v2 has MARKER_V2:', v2.includes('MARKER_V2'), 'has MARKER_V1:', v2.includes('MARKER_V1'))
    expect(v2).toContain('MARKER_V2')
    expect(v2).not.toContain('MARKER_V1')
    console.log('ALL ASSERTIONS PASSED')
  } finally {
    ws?.close()
    server.kill()
    await server.exited
  }
}, 180000)
