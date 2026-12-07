import { afterEach, expect, test } from 'bun:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

type Proc = ReturnType<typeof Bun.spawn>
const roots: string[] = []
const children: Proc[] = []

function track<T extends Proc>(proc: T): T {
  children.push(proc)
  return proc
}

async function waitFor(predicate: () => Promise<boolean>, timeoutMs: number, stepMs: number, label: string) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (await predicate()) return
    await delay(stepMs)
  }
  throw new Error(`Timed out waiting for ${label}`)
}

async function portListening(port: number): Promise<boolean> {
  const proc = Bun.spawn(['bash', '-lc', `lsof -nP -iTCP:${port} -sTCP:LISTEN`], { stdout: 'pipe', stderr: 'pipe' })
  const exitCode = await proc.exited
  return exitCode === 0
}

async function pidsListening(port: number): Promise<string[]> {
  const proc = Bun.spawn(['bash', '-lc', `lsof -t -nP -iTCP:${port} -sTCP:LISTEN | sort -u`], { stdout: 'pipe', stderr: 'pipe' })
  const stdout = await new Response(proc.stdout).text()
  await proc.exited
  return stdout.split(/\s+/).filter(Boolean)
}

afterEach(async () => {
  for (const child of children.splice(0)) {
    try { child.kill('SIGKILL') } catch {}
    try { await Promise.race([child.exited, delay(2000)]) } catch {}
  }
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true })
})

test('SIGTERM to nitro-ui start frees port 8081', async () => {
  const root = mkdtempSync(join(tmpdir(), 'nitro-ui-start-'))
  roots.push(root)

  const command = [
    'bun',
    'packages/nitro-ui-cli/src/cli.ts',
    'start',
    '--root',
    root,
  ]

  const proc = track(Bun.spawn(command, {
    cwd: resolve(import.meta.dir, '../../..'),
    stdin: 'ignore',
    stdout: 'pipe',
    stderr: 'pipe',
    env: {
      ...process.env,
      NITRO_UI_TEST_NO_DNS_SD: '1',
    },
  }))

  const stdoutText = new Response(proc.stdout).text()
  const stderrText = new Response(proc.stderr).text()

  try {
    await waitFor(() => portListening(8081), 30000, 250, 'port 8081 to start listening')
    const before = await pidsListening(8081)
    expect(before.length).toBeGreaterThan(0)

    proc.kill('SIGTERM')
    const exitCode = await Promise.race([proc.exited, delay(15000).then(() => -999)])
    expect(exitCode).toBe(0)

    await waitFor(async () => (await portListening(8081)) === false, 15000, 250, 'port 8081 to be released')
  } catch (error) {
    const stdout = await stdoutText
    const stderr = await stderrText
    throw new Error(`${error instanceof Error ? error.message : String(error)}\n--- stdout ---\n${stdout}\n--- stderr ---\n${stderr}`)
  }
})
