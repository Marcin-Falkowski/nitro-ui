import { expect, test } from 'bun:test'
import { mkdtemp, rm, mkdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { once } from 'node:events'
import net from 'node:net'

const repoRoot = resolve(import.meta.dir, '..', '..', '..')
const cliEntry = join(repoRoot, 'packages/nitro-ui-cli/src/cli.ts')

async function makeApp(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), 'nitro-ui-start-signal-'))
  await mkdir(join(root, 'src'), { recursive: true })
  await mkdir(join(root, 'ios'), { recursive: true })
  await writeFile(join(root, 'app.json'), JSON.stringify({ name: 'SignalApp' }))
  await writeFile(join(root, 'src/index.tsx'), 'export default null\n')
  await writeFile(join(root, 'ios/NitroUI.xcodeproj'), '')
  return root
}

async function waitForPort(port: number, timeoutMs: number): Promise<void> {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    const connected = await new Promise<boolean>((resolve) => {
      const socket = net.createConnection({ host: '127.0.0.1', port })
      socket.once('connect', () => {
        socket.destroy()
        resolve(true)
      })
      socket.once('error', () => resolve(false))
    })
    if (connected) return
    await Bun.sleep(100)
  }
  throw new Error(`Timed out waiting for port ${port}`)
}

async function assertPortClosed(port: number, timeoutMs: number): Promise<void> {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    const connected = await new Promise<boolean>((resolve) => {
      const socket = net.createConnection({ host: '127.0.0.1', port })
      socket.once('connect', () => {
        socket.destroy()
        resolve(true)
      })
      socket.once('error', () => resolve(false))
    })
    if (!connected) return
    await Bun.sleep(100)
  }
  throw new Error(`Port ${port} stayed open`)
}

test('SIGTERM to nitro-ui start stops the dev server and frees port 8081', async () => {
  const appRoot = await makeApp()
  const proc = Bun.spawn([process.execPath, cliEntry, 'start', '--root', appRoot], {
    cwd: repoRoot,
    env: { ...process.env },
    stdout: 'pipe',
    stderr: 'pipe',
  })

  const stdoutText = new Response(proc.stdout).text()
  const stderrText = new Response(proc.stderr).text()

  try {
    await waitForPort(8081, 30000)
    expect(proc.kill('SIGTERM')).toBe(true)
    expect(await proc.exited).toBe(0)
    await assertPortClosed(8081, 15000)

    const second = Bun.spawn([process.execPath, cliEntry, 'start', '--root', appRoot], {
      cwd: repoRoot,
      env: { ...process.env },
      stdout: 'pipe',
      stderr: 'pipe',
    })
    try {
      await waitForPort(8081, 30000)
    } finally {
      second.kill('SIGTERM')
      await second.exited
      await new Response(second.stdout).text()
      await new Response(second.stderr).text()
    }
  } finally {
    proc.kill('SIGTERM')
    await proc.exited
    const out = await stdoutText
    const err = await stderrText
    if (out || err) {
      await writeFile(join(process.env.EVIDENCE_DIR!, 'start-signal-test.log'), `STDOUT:\n${out}\nSTDERR:\n${err}\n`)
    }
    await rm(appRoot, { recursive: true, force: true })
  }
}, 90000)
