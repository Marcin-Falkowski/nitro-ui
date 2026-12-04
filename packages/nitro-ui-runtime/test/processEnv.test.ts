import { expect, mock, test } from 'bun:test'

class Stub {}
mock.module('nitro-ui-core', () => ({
  AnimationFrameScheduler: Stub,
  Performance: Stub,
  Timers: Stub,
  Logger: { info() {}, debug() {}, warn() {}, error() {} },
}))
mock.module('../src/webURL', () => ({ URL: Stub, URLSearchParams: Stub }))
mock.module('nitro-networking/installNetworkingGlobals', () => ({ installNetworkingGlobals() {} }))
;(globalThis as any).HermesInternal = { enqueueJob() {} }

// Issue #1145: process.env must not be installed as a string.
test('process.env is an object, so process.env.API_URL reads undefined without string property access', async () => {
  await import('../src/installGlobals')
  expect(typeof (globalThis as any).process.env).toBe('object')
  expect((globalThis as any).process.env).not.toBeNull()
  expect((globalThis as any).process.env.API_URL).toBeUndefined()
})
