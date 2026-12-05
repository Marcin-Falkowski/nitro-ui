import { expect, test } from 'bun:test'
import { mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawn } from 'bun'

const repoRoot = new URL('../../..', import.meta.url).pathname
const devPort = 8081

async function waitFor(check: () => Promise<boolean>, timeoutMs = 15000, intervalMs = 100) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    if (await check()) return
    await Bun.sleep(intervalMs)
  }
  throw new Error(`Timed out after ${timeoutMs}ms`)
}

async function createFixture() {
  const root = await mkdtemp(join(tmpdir(), 'nitro-ui-dev-server-'))
  const appRoot = join(root, 'apps', 'fixture')
  await mkdir(join(appRoot, 'src'), { recursive: true })
  await writeFile(join(appRoot, 'src', 'app.tsx'), `export default function App() { return null }\n`)
  return { root, entry: join(appRoot, 'src', 'app.tsx') }
}

function startServer(entry: string) {
  return spawn({
    cmd: [
      'bun',
      'packages/bundler/src/dev.ts',
      entry,
      '--ios-project',
      'ios/Fixture.xcodeproj',
      '--ios-scheme',
      'Fixture',
      '--react-compiler',
      'false',
    ],
    cwd: repoRoot,
    stdout: 'pipe',
    stderr: 'pipe',
    env: {
      ...process.env,
      PATH: process.env.PATH ?? '',
      BUN_INSTALL_CACHE_DIR: process.env.BUN_INSTALL_CACHE_DIR ?? join(rootFallback(), '.bun-cache'),
    },
  })
}

function rootFallback() {
  return tmpdir()
}

test('manifest and app.js expose matching current bundle IDs and manifest 304s by ETag', async () => {
  const fixture = await createFixture()
  const server = startServer(fixture.entry)
  try {
    await waitFor(async () => {
      try {
        const response = await fetch(`http://127.0.0.1:${devPort}/manifest?platform=ios`)
        return response.ok
      } catch {
        return false
      }
    })

    await waitFor(async () => {
      const response = await fetch(`http://127.0.0.1:${devPort}/manifest?platform=ios`)
      const body = await response.json() as { versions: { 'client.js': string, 'app.js'?: string } }
      return typeof body.versions['app.js'] === 'string'
    })

    const manifest = await fetch(`http://127.0.0.1:${devPort}/manifest?platform=ios`)
    expect(manifest.status).toBe(200)
    const manifestTag = manifest.headers.get('etag')
    const manifestBody = await manifest.json() as { versions: { 'client.js': string, 'app.js'?: string } }
    expect(typeof manifestBody.versions['client.js']).toBe('string')
    expect(typeof manifestBody.versions['app.js']).toBe('string')
    expect(manifestTag).toBe(`"${manifestBody.versions['app.js']}"`)

    const app = await fetch(`http://127.0.0.1:${devPort}/app.js?platform=ios`)
    expect(app.status).toBe(200)
    expect(app.headers.get('etag')).toBe(manifestTag)
    expect(app.headers.get('content-type')).toContain('application/javascript')

    const notModified = await fetch(`http://127.0.0.1:${devPort}/manifest?platform=ios`, {
      headers: { 'If-None-Match': manifestTag! },
    })
    expect(notModified.status).toBe(304)
    expect(notModified.headers.get('etag')).toBe(manifestTag)
  } finally {
    server.kill()
    await server.exited
    await rm(fixture.root, { recursive: true, force: true })
  }
}, 30000)

test('manifest omits app.js while a rebuild is stale, then restores it after the build completes', async () => {
  const fixture = await createFixture()
  const server = startServer(fixture.entry)
  const appFile = fixture.entry
  try {
    await waitFor(async () => {
      try {
        const response = await fetch(`http://127.0.0.1:${devPort}/manifest?platform=ios`)
        const body = await response.json() as { versions: { 'app.js'?: string } }
        return typeof body.versions['app.js'] === 'string'
      } catch {
        return false
      }
    })

    await writeFile(appFile, `export default function App() {\n  const x =\n  return null\n}\n`)

    await waitFor(async () => {
      const response = await fetch(`http://127.0.0.1:${devPort}/manifest?platform=ios`)
      const body = await response.json() as { versions: { 'app.js'?: string } }
      return body.versions['app.js'] === undefined
    })

    const brokenApp = await fetch(`http://127.0.0.1:${devPort}/app.js?platform=ios`)
    expect(brokenApp.status).toBe(500)

    await writeFile(appFile, `export default function App() { return null }\n`)

    await waitFor(async () => {
      const response = await fetch(`http://127.0.0.1:${devPort}/manifest?platform=ios`)
      const body = await response.json() as { versions: { 'app.js'?: string } }
      return typeof body.versions['app.js'] === 'string'
    })
  } finally {
    server.kill()
    await server.exited
    await rm(fixture.root, { recursive: true, force: true })
  }
}, 30000)
