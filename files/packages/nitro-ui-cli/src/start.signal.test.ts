import { afterEach, beforeEach, describe, expect, test, mock } from 'bun:test'

type Spawned = {
  kill: ReturnType<typeof mock>
  exited: Promise<number>
}

const originalExecPath = process.execPath
const listeners = new Map<string, Set<(...args: any[]) => void>>()
const originalOn = process.on.bind(process)
const originalOff = process.off.bind(process)

function emit(signal: string) {
  for (const listener of listeners.get(signal) ?? []) listener()
}

beforeEach(() => {
  listeners.clear()
  process.on = ((event: any, listener: any) => {
    const key = String(event)
    const set = listeners.get(key) ?? new Set()
    set.add(listener)
    listeners.set(key, set)
    return process
  }) as typeof process.on
  process.off = ((event: any, listener: any) => {
    listeners.get(String(event))?.delete(listener)
    return process
  }) as typeof process.off
  Object.defineProperty(process, 'execPath', { value: '/bun', configurable: true })
})

afterEach(() => {
  process.on = originalOn as typeof process.on
  process.off = originalOff as typeof process.off
  Object.defineProperty(process, 'execPath', { value: originalExecPath, configurable: true })
  process.exitCode = undefined
  mock.restore()
})

describe('start signal handling', () => {
  test.each(['SIGTERM', 'SIGHUP', 'SIGINT'] as const)('%s stops spawned dev server once and uses its exit code', async (signal) => {
    const child: Spawned = {
      kill: mock(() => undefined),
      exited: Promise.resolve(0),
    }

    mock.module('./appConfig', () => ({
      readAppConfig: async () => ({
        entry: 'src/index.tsx',
        ios: { project: 'ios/NitroUI.xcodeproj', scheme: 'NitroUI' },
        reactCompiler: false,
        bundler: { plugins: [] },
      }),
    }))
    mock.module('./packageDirectory', () => ({ packageDirectory: () => '/tmp/nitro-ui-bundler' }))
    ;(Bun as any).spawn = mock(() => child)

    const { start } = await import(`./start.ts?signal=${signal}&t=${Date.now()}`)
    const pending = start('/app')

    expect(listeners.get(signal)?.size).toBe(1)
    emit(signal)
    emit(signal)
    emit(signal)

    await pending

    expect(child.kill).toHaveBeenCalledTimes(1)
    expect(child.kill).toHaveBeenCalledWith('SIGTERM')
    expect(process.exitCode).toBe(0)
    expect(listeners.get(signal)?.size ?? 0).toBe(0)
  })
})
