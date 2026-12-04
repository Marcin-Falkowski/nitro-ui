import { beforeEach, describe, expect, mock, test } from 'bun:test'

const DEV_SERVER_URL = 'http://127.0.0.1:8081'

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

describe('startTerminal banner', () => {
  const originalEnv = process.env.NO_COLOR

  beforeEach(() => {
    mock.restore()
    if (originalEnv === undefined) delete process.env.NO_COLOR
    else process.env.NO_COLOR = originalEnv
  })

  test('prints braille logo and orange prompt when stdout is a TTY and NO_COLOR is unset', async () => {
    delete process.env.NO_COLOR

    const logs: string[] = []
    const processModule = await import('node:process')
    const readlineModule = await import('node:readline')
    const configModule = await import('../src/config')

    mock.module('node:process', () => ({
      ...processModule,
      env: process.env,
      stdin: makeStdin(),
      stdout: makeStdout(true),
    }))
    mock.module('node:readline', () => ({
      ...readlineModule,
      emitKeypressEvents() {},
    }))
    mock.module('../src/config', () => ({
      ...configModule,
      devServerURL: DEV_SERVER_URL,
    }))

    using logSpy = mock.method(console, 'log', (value: string) => {
      logs.push(value)
    })

    const { startTerminal } = await import('../src/terminal')
    startTerminal('entry.ts', {} as never, { reload() {}, toggleDevMenu() {}, async close() {} })

    expect(logSpy).toHaveBeenCalledTimes(1)
    const output = logs[0]!
    expect(output).toContain('⠤⠬⠭⠭⠭')
    expect(output).toContain('NitroUI waiting on ' + DEV_SERVER_URL)
    expect(output).toContain('\x1b[38;2;255;90;11m›\x1b[39m NitroUI waiting on ' + DEV_SERVER_URL)
    expect(output).toContain('\x1b[38;2;255;90;11m       ⠤⠬⠭⠭⠭⠭⠭⠤⠤⠤⠬⠭⠭⠥\x1b[39m')
  })

  test('disables ANSI color when NO_COLOR is set', async () => {
    process.env.NO_COLOR = '1'

    const logs: string[] = []
    const processModule = await import('node:process')
    const readlineModule = await import('node:readline')
    const configModule = await import('../src/config')

    mock.module('node:process', () => ({
      ...processModule,
      env: process.env,
      stdin: makeStdin(),
      stdout: makeStdout(true),
    }))
    mock.module('node:readline', () => ({
      ...readlineModule,
      emitKeypressEvents() {},
    }))
    mock.module('../src/config', () => ({
      ...configModule,
      devServerURL: DEV_SERVER_URL,
    }))

    using logSpy = mock.method(console, 'log', (value: string) => {
      logs.push(value)
    })

    const { startTerminal } = await import('../src/terminal')
    startTerminal('entry.ts', {} as never, { reload() {}, toggleDevMenu() {}, async close() {} })

    expect(logSpy).toHaveBeenCalledTimes(1)
    const output = logs[0]!
    expect(output).toContain('› NitroUI waiting on ' + DEV_SERVER_URL)
    expect(output).not.toContain('\x1b[38;2;255;90;11m')
  })

  test('disables ANSI color when stdout is not a TTY', async () => {
    delete process.env.NO_COLOR

    const logs: string[] = []
    const processModule = await import('node:process')
    const readlineModule = await import('node:readline')
    const configModule = await import('../src/config')

    mock.module('node:process', () => ({
      ...processModule,
      env: process.env,
      stdin: makeStdin(),
      stdout: makeStdout(false),
    }))
    mock.module('node:readline', () => ({
      ...readlineModule,
      emitKeypressEvents() {},
    }))
    mock.module('../src/config', () => ({
      ...configModule,
      devServerURL: DEV_SERVER_URL,
    }))

    using logSpy = mock.method(console, 'log', (value: string) => {
      logs.push(value)
    })

    const { startTerminal } = await import('../src/terminal')
    startTerminal('entry.ts', {} as never, { reload() {}, toggleDevMenu() {}, async close() {} })

    expect(logSpy).toHaveBeenCalledTimes(1)
    const output = logs[0]!
    expect(output).toContain('› NitroUI waiting on ' + DEV_SERVER_URL)
    expect(output).not.toContain('\x1b[38;2;255;90;11m')
  })
})
