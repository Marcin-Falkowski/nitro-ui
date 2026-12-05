import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'

const loggerState = {
  info: mock(() => {}),
  debug: mock(() => {}),
  warn: mock(() => {}),
  error: mock(() => {}),
}

const timersState = {
  timeoutCallbacks: [] as Array<() => void>,
  intervalCallbacks: [] as Array<() => void>,
}

const rafState = {
  callbacks: [] as Array<(time: number) => void>,
}

const jobState = {
  jobs: [] as Array<() => void>,
}

mock.module('nitro-ui-core', () => ({
  Logger: loggerState,
  Performance: class Performance {},
  Timers: class Timers {
    setTimeout(callback: () => void, _ms: number) {
      timersState.timeoutCallbacks.push(callback)
      return timersState.timeoutCallbacks.length
    }
    clearTimeout(_id: number) {}
    setInterval(callback: () => void, _ms: number) {
      timersState.intervalCallbacks.push(callback)
      return timersState.intervalCallbacks.length
    }
    clearInterval(_id: number) {}
  },
  AnimationFrameScheduler: class AnimationFrameScheduler {
    requestAnimationFrame(callback: (time: number) => void) {
      rafState.callbacks.push(callback)
      return rafState.callbacks.length
    }
    cancelAnimationFrame(_handle: number) {}
  },
}))

mock.module('nitro-networking/installNetworkingGlobals', () => ({
  installNetworkingGlobals: () => {},
}))

describe('installGlobals ErrorUtils integration', () => {
  const originalConsole = globalThis.console
  const originalProcess = (globalThis as Record<string, unknown>).process
  const originalPerformance = (globalThis as Record<string, unknown>).performance
  const originalErrorUtils = (globalThis as Record<string, unknown>).ErrorUtils
  const originalSetTimeout = globalThis.setTimeout
  const originalClearTimeout = globalThis.clearTimeout
  const originalSetInterval = globalThis.setInterval
  const originalClearInterval = globalThis.clearInterval
  const originalRequestAnimationFrame = globalThis.requestAnimationFrame
  const originalCancelAnimationFrame = globalThis.cancelAnimationFrame
  const originalQueueMicrotask = globalThis.queueMicrotask
  const originalHermesInternal = (globalThis as Record<string, unknown>).HermesInternal

  beforeEach(async () => {
    loggerState.info.mockClear()
    loggerState.debug.mockClear()
    loggerState.warn.mockClear()
    loggerState.error.mockClear()
    timersState.timeoutCallbacks.length = 0
    timersState.intervalCallbacks.length = 0
    rafState.callbacks.length = 0
    jobState.jobs.length = 0

    ;(globalThis as Record<string, unknown>).HermesInternal = {
      enqueueJob: (job: () => void) => {
        jobState.jobs.push(job)
      },
    }

    await import('./installGlobals')
  })

  afterEach(() => {
    globalThis.console = originalConsole
    ;(globalThis as Record<string, unknown>).process = originalProcess
    ;(globalThis as Record<string, unknown>).performance = originalPerformance
    ;(globalThis as Record<string, unknown>).ErrorUtils = originalErrorUtils
    globalThis.setTimeout = originalSetTimeout
    globalThis.clearTimeout = originalClearTimeout
    globalThis.setInterval = originalSetInterval
    globalThis.clearInterval = originalClearInterval
    globalThis.requestAnimationFrame = originalRequestAnimationFrame
    globalThis.cancelAnimationFrame = originalCancelAnimationFrame
    globalThis.queueMicrotask = originalQueueMicrotask
    ;(globalThis as Record<string, unknown>).HermesInternal = originalHermesInternal
  })

  test('setTimeout reports thrown callbacks as non-fatal through ErrorUtils', () => {
    const received: Array<{ error: unknown; isFatal: boolean }> = []
    ErrorUtils.setGlobalHandler((error, isFatal) => {
      received.push({ error, isFatal })
    })

    const error = new Error('timeout boom')
    setTimeout(() => {
      throw error
    }, 0)

    expect(timersState.timeoutCallbacks).toHaveLength(1)
    expect(() => timersState.timeoutCallbacks[0]!()).not.toThrow()
    expect(received).toEqual([{ error, isFatal: false }])
  })

  test('setInterval continues after a thrown callback', () => {
    const received: boolean[] = []
    let calls = 0
    ErrorUtils.setGlobalHandler((_error, isFatal) => {
      received.push(isFatal)
    })

    setInterval(() => {
      calls += 1
      if (calls === 1) throw new Error('interval boom')
    }, 0)

    const callback = timersState.intervalCallbacks[0]
    expect(callback).toBeDefined()
    expect(() => callback!()).not.toThrow()
    expect(() => callback!()).not.toThrow()
    expect(calls).toBe(2)
    expect(received).toEqual([false])
  })

  test('requestAnimationFrame reports thrown callbacks as non-fatal', () => {
    const received: Array<{ error: unknown; isFatal: boolean }> = []
    ErrorUtils.setGlobalHandler((error, isFatal) => {
      received.push({ error, isFatal })
    })
    const error = new Error('raf boom')

    requestAnimationFrame(() => {
      throw error
    })

    expect(rafState.callbacks).toHaveLength(1)
    expect(() => rafState.callbacks[0]!(123)).not.toThrow()
    expect(received).toEqual([{ error, isFatal: false }])
  })

  test('queueMicrotask reports thrown callbacks as non-fatal', () => {
    const received: Array<{ error: unknown; isFatal: boolean }> = []
    ErrorUtils.setGlobalHandler((error, isFatal) => {
      received.push({ error, isFatal })
    })
    const error = new Error('microtask boom')

    queueMicrotask(() => {
      throw error
    })

    expect(jobState.jobs).toHaveLength(1)
    expect(() => jobState.jobs[0]!()).not.toThrow()
    expect(received).toEqual([{ error, isFatal: false }])
  })

  test('non-function callbacks still throw at scheduling time', () => {
    expect(() => setTimeout(123 as never, 0)).toThrow(new TypeError('The callback must be a function.'))
    expect(() => setInterval(null as never, 0)).toThrow(new TypeError('The callback must be a function.'))
    expect(() => requestAnimationFrame('nope' as never)).toThrow(new TypeError('The callback must be a function.'))
    expect(() => queueMicrotask({} as never)).toThrow(new TypeError('The callback must be a function.'))
  })

  test('reportFatalError passes isFatal true to the installed handler', () => {
    const received: Array<{ error: unknown; isFatal: boolean }> = []
    const error = new Error('fatal')

    ErrorUtils.setGlobalHandler((reported, isFatal) => {
      received.push({ error: reported, isFatal })
    })

    ErrorUtils.reportFatalError(error)
    expect(received).toEqual([{ error, isFatal: true }])
  })

  test('handler failures log both errors through Logger.error', () => {
    const thrownByHandler = new Error('handler boom')
    const original = new Error('original boom')
    ErrorUtils.setGlobalHandler(() => {
      throw thrownByHandler
    })

    ErrorUtils.reportError(original)

    expect(loggerState.error).toHaveBeenCalledTimes(1)
    expect(String(loggerState.error.mock.calls[0]![0])).toContain('The global error handler threw:')
    expect(String(loggerState.error.mock.calls[0]![0])).toContain('handler boom')
    expect(String(loggerState.error.mock.calls[0]![0])).toContain('while handling:')
    expect(String(loggerState.error.mock.calls[0]![0])).toContain('original boom')
  })
})
