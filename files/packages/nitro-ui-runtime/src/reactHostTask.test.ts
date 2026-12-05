import { afterEach, beforeEach, expect, mock, test } from 'bun:test'

const originalQueueMicrotask = globalThis.queueMicrotask
const originalSetTimeout = globalThis.setTimeout
const originalClearTimeout = globalThis.clearTimeout
const originalSetImmediate = (globalThis as typeof globalThis & { setImmediate?: typeof setTimeout }).setImmediate

beforeEach(() => {
  mock.restore()
  mock.module('nitro-ui-core', () => ({ Platform: { OS: 'ios' as const } }))
})

afterEach(() => {
  globalThis.queueMicrotask = originalQueueMicrotask
  globalThis.setTimeout = originalSetTimeout
  globalThis.clearTimeout = originalClearTimeout
  ;(globalThis as typeof globalThis & { setImmediate?: typeof setTimeout }).setImmediate = originalSetImmediate
})

async function importFresh() {
  return await import(`./reactHostTask.ts?test=${Math.random()}`)
}

test('run delivers the first claimed host task and leaves older queued work first', async () => {
  const microtasks: Array<() => void> = []
  const timeouts: Array<{ active: boolean; callback: () => void }> = []
  const cleared: number[] = []
  const events: string[] = []

  globalThis.queueMicrotask = (callback: VoidFunction) => {
    microtasks.push(callback)
  }
  globalThis.setTimeout = ((callback: TimerHandler) => {
    const task = { active: true, callback: callback as () => void }
    timeouts.push(task)
    return timeouts.length - 1
  }) as typeof setTimeout
  globalThis.clearTimeout = ((id: number) => {
    cleared.push(id)
    const task = timeouts[id]
    if (task) task.active = false
  }) as typeof clearTimeout
  ;(globalThis as typeof globalThis & { setImmediate?: undefined }).setImmediate = undefined

  const { createFirstReactHostTask, reactSetImmediate } = await importFresh()
  expect(typeof reactSetImmediate).toBe('function')

  reactSetImmediate!(() => events.push('older'))
  const first = createFirstReactHostTask()
  first.scheduleMicrotask(() => {
    reactSetImmediate!(() => events.push('claimed'))
    reactSetImmediate!(() => events.push('later'))
  })

  expect(microtasks).toHaveLength(1)
  microtasks.shift()!()
  expect(timeouts).toHaveLength(3)
  expect(events).toEqual([])

  first.run()
  expect(events).toEqual(['claimed'])
  expect(cleared).toEqual([1])

  timeouts[0].callback()
  timeouts[2].callback()
  expect(events).toEqual(['claimed', 'older', 'later'])
})

test('if run happens before scheduling, the first task falls back to the timer path', async () => {
  const microtasks: Array<() => void> = []
  const timeouts: Array<() => void> = []
  const events: string[] = []

  globalThis.queueMicrotask = (callback: VoidFunction) => {
    microtasks.push(callback)
  }
  globalThis.setTimeout = ((callback: TimerHandler) => {
    timeouts.push(callback as () => void)
    return timeouts.length - 1
  }) as typeof setTimeout
  globalThis.clearTimeout = (() => {}) as typeof clearTimeout
  ;(globalThis as typeof globalThis & { setImmediate?: undefined }).setImmediate = undefined

  const { createFirstReactHostTask, reactSetImmediate } = await importFresh()
  const first = createFirstReactHostTask()
  first.run()
  first.scheduleMicrotask(() => {
    reactSetImmediate!(() => events.push('timer'))
  })

  microtasks.shift()!()
  expect(events).toEqual([])
  expect(timeouts).toHaveLength(1)
  timeouts[0]!()
  expect(events).toEqual(['timer'])
})
