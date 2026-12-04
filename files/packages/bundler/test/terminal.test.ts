import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'

const DEV_SERVER_URL = 'http://127.0.0.1:8081'
const EXIT = Symbol('exit')

function makeStdin() {
  return {
    isTTY: false,
    setRawMode() {},
    on() {},
    off() {},
    pause() {},
    resume() {},
  }
}

function makeStdout(isTTY: boolean) {
  return { isTTY }
}

async function loadTerminal({ isTTY, noColor }: { isTTY: boolean; noColor?: string }) {
  mock.restore()

  if (noColor === undefined) delete process.env.NO_COLOR
  else process.env.NO_COLOR = noColor

  const processModule = await import('node:process')
  const readlineModule = await import('node:readline')
  const configModule = await import('../src/config')

  const logs: string[] = []

  mock.module('node:process', () => ({
    ...processModule,
    env: process.env,
    stdin: makeStdin(),
    stdout: makeStdout(isTTY),
    once() {},
    exit() {
      throw EXIT
    },
  }))
  mock.module('node:readline', () => ({
    ...readlineModule,
    emitKeypressEvents() {},
  }))
  mock.module('../src/config', () => ({
    ...configModule,
    devServerURL: DEV_SERVER_URL,
  }))

  const originalLog = console.log
  console.log = (value?: unknown) => {
    logs.push(String(value))
  }

  const modulePath = `../src/terminal.ts?case=${isTTY ? 'tty' : 'pipe'}-${noColor ?? 'unset'}-${Math.random()}`
  const { startTerminal } = await import(modulePath)
  startTerminal('entry.ts', {} as never, { reload() {}, toggleDevMenu() {}, async close() {} })

  console.log = originalLog
  return logs[0] ?? ''
}

describe('startTerminal banner', () => {
  const originalNoColor = process.env.NO_COLOR

  beforeEach(() => {
    if (originalNoColor === undefined) delete process.env.NO_COLOR
    else process.env.NO_COLOR = originalNoColor
    mock.restore()
  })

  afterEach(() => {
    if (originalNoColor === undefined) delete process.env.NO_COLOR
    else process.env.NO_COLOR = originalNoColor
    mock.restore()
  })

  test('prints braille logo and orange prompt when stdout is a TTY and NO_COLOR is unset', async () => {
    const output = await loadTerminal({ isTTY: true })

    expect(output).toContain('⠤⠬⠭⠭⠭')
    expect(output).toContain('NitroUI waiting on ' + DEV_SERVER_URL)
    expect(output).toContain('\x1b[38;2;255;90;11m›\x1b[39m NitroUI waiting on ' + DEV_SERVER_URL)
    expect(output).toContain('\x1b[38;2;255;90;11m       ⠤⠬⠭⠭⠭⠭⠭⠤⠤⠤⠬⠭⠭⠥\x1b[39m')
  })

  test('disables ANSI color when NO_COLOR is set', async () => {
    const output = await loadTerminal({ isTTY: true, noColor: '1' })

    expect(output).toContain('› NitroUI waiting on ' + DEV_SERVER_URL)
    expect(output).not.toContain('\x1b[38;2;255;90;11m')
  })

  test('disables ANSI color when stdout is not a TTY', async () => {
    const output = await loadTerminal({ isTTY: false })

    expect(output).toContain('› NitroUI waiting on ' + DEV_SERVER_URL)
    expect(output).not.toContain('\x1b[38;2;255;90;11m')
  })
})
