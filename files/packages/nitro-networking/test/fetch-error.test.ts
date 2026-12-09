import {test, expect, mock} from 'bun:test'

let nativeImpl: (url: string, options: unknown, native: unknown) => Promise<any> = () => Promise.reject(new Error('unset'))

mock.module('../src/index', () => ({
  Networking: {fetch: (u: string, o: unknown, n: unknown) => nativeImpl(u, o, n)},
  RequestMethod: {GET: 0, HEAD: 1, POST: 2, PUT: 3, DELETE: 4, PATCH: 5, OPTIONS: 6},
}))
mock.module('../src/specs/FetchCancellation.nitro', () => ({
  FetchCancellation: class { cancelled = false; cancel() { this.cancelled = true } },
}))

const {fetch} = await import('../src/fetch')

class TestSignal {
  aborted = false
  reason: unknown = undefined
  private listeners = new Set<() => void>()
  addEventListener(_t: 'abort', l: () => void) { this.listeners.add(l) }
  removeEventListener(_t: 'abort', l: () => void) { this.listeners.delete(l) }
  abort(reason: unknown) { this.aborted = true; this.reason = reason; for (const l of [...this.listeners]) l() }
}

async function rejection(p: Promise<unknown>): Promise<unknown> {
  try { await p } catch (e) { return e }
  throw new Error('expected rejection')
}

test('native Error rejection becomes TypeError with message and cause', async () => {
  const native = new Error('Could not connect to the server.')
  nativeImpl = () => Promise.reject(native)
  const e: any = await rejection(fetch('http://127.0.0.1:1/'))
  console.log('error-case', e?.constructor?.name, e?.name, JSON.stringify(e?.message))
  expect(e).toBeInstanceOf(TypeError)
  expect(e.name).toBe('TypeError')
  expect(e.message).toBe('Could not connect to the server.')
  expect(e.cause).toBe(native)
})

test('native TypeError passes through as the same object', async () => {
  const native = new TypeError('bad url')
  nativeImpl = () => Promise.reject(native)
  const e = await rejection(fetch('not a url'))
  expect(e).toBe(native)
})

test('non-Error native rejection becomes TypeError', async () => {
  nativeImpl = () => Promise.reject('plain string failure')
  const e: any = await rejection(fetch('http://x/'))
  expect(e).toBeInstanceOf(TypeError)
  expect(e.message).toBe('plain string failure')
  expect(e.cause).toBe('plain string failure')
})

test('synchronous throw from Networking.fetch becomes rejected TypeError', async () => {
  nativeImpl = () => { throw new Error('sync native failure') }
  const p = fetch('http://x/')
  expect(p).toBeInstanceOf(Promise)
  const e: any = await rejection(p)
  expect(e).toBeInstanceOf(TypeError)
  expect(e.message).toBe('sync native failure')
})

test('native failure with signal (not aborted) is TypeError', async () => {
  nativeImpl = () => Promise.reject(new Error('refused'))
  const signal = new TestSignal()
  const e: any = await rejection(fetch('http://x/', {signal}))
  expect(e).toBeInstanceOf(TypeError)
  expect(e.message).toBe('refused')
})

test('mid-flight abort rejects with custom reason, not TypeError', async () => {
  let rejectNative!: (e: unknown) => void
  nativeImpl = () => new Promise((_r, rej) => { rejectNative = rej })
  const signal = new TestSignal()
  const p = fetch('http://x/', {signal})
  await Promise.resolve()
  const reason = {custom: true}
  signal.abort(reason)
  rejectNative(new Error('cancelled'))
  const e = await rejection(p)
  expect(e).toBe(reason)
})

test('native rejection after abort uses abort reason', async () => {
  const reason = new Error('timeout'); reason.name = 'TimeoutError'
  const signal = new TestSignal()
  nativeImpl = () => { signal.abort(reason); return Promise.reject(new Error('cancelled')) }
  const e = await rejection(fetch('http://x/', {signal}))
  expect(e).toBe(reason)
})

test('pre-aborted signal rejects with reason', async () => {
  const signal = new TestSignal(); signal.abort('why')
  const e = await rejection(fetch('http://x/', {signal}))
  expect(e).toBe('why')
})

test('unsupported method still TypeError with its own message', async () => {
  nativeImpl = () => Promise.reject(new Error('should not be called'))
  const e: any = await rejection(fetch('http://x/', {method: 'BOGUS' as any}))
  expect(e).toBeInstanceOf(TypeError)
  expect(e.message).toBe('Unsupported HTTP method: BOGUS')
})

test('success still resolves a response', async () => {
  nativeImpl = () => Promise.resolve({status: 200, ok: true, headerEntries: []})
  const r = await fetch('http://x/')
  expect(r.status).toBe(200)
  expect(r.ok).toBe(true)
})
