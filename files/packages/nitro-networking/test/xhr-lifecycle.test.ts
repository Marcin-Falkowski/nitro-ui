import { beforeEach, describe, expect, it, mock } from 'bun:test'
import path from 'node:path'

// Test doubles for the native layer only. XMLHttpRequest, AbortController, Body, Blob and Headers are the real sources.
enum RequestMethod { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS }

class FakeCancellation {
  cancelled = false
  cancel(): void { this.cancelled = true }
}

class FakeResponse {
  readonly statusText = ''
  readonly redirected = false
  readonly type = 'basic'
  readonly ok = true
  readonly headers = {}
  readonly bodyUsed = false
  readonly headerEntries: { name: string, value: string }[]
  reads = 0
  private queue: (ArrayBuffer | undefined)[] = []
  private waiter: ((value: ArrayBuffer | undefined) => void) | undefined
  constructor(readonly url: string, headers: [string, string][] = [], readonly status = 200) {
    this.headerEntries = headers.map(([name, value]) => ({ name, value }))
  }
  push(chunk: string | Uint8Array): void {
    const bytes = typeof chunk === 'string' ? new TextEncoder().encode(chunk) : chunk
    this.deliver(bytes.slice().buffer)
  }
  end(): void { this.deliver(undefined) }
  private deliver(value: ArrayBuffer | undefined): void {
    const waiter = this.waiter
    if (waiter) { this.waiter = undefined; waiter(value) } else this.queue.push(value)
  }
  readBodyChunk(): Promise<ArrayBuffer | undefined> {
    this.reads++
    if (this.queue.length > 0) return Promise.resolve(this.queue.shift())
    return new Promise((resolve) => { this.waiter = resolve })
  }
  cancelBody(): void {}
}

interface Call { url: string, options: any, cancellation: FakeCancellation, resolve: (r: FakeResponse) => void, reject: (e: unknown) => void }
const calls: Call[] = []

mock.module(path.resolve(import.meta.dir, '../src/specs/Networking.nitro.ts'), () => ({
  RequestMethod,
  Networking: {
    fetch(url: string, options: unknown, cancellation: FakeCancellation) {
      return new Promise((resolve, reject) => { calls.push({ url, options, cancellation, resolve, reject }) })
    },
  },
}))
mock.module(path.resolve(import.meta.dir, '../src/specs/FetchCancellation.nitro.ts'), () => ({ FetchCancellation: FakeCancellation }))

const { XMLHttpRequest } = await import('../src/XMLHttpRequest')
const { Blob } = await import('../src/Blob')

const tick = (ms = 0) => new Promise<void>((resolve) => setTimeout(resolve, ms))
const types = ['loadstart', 'progress', 'load', 'loadend', 'abort', 'error', 'timeout'] as const

function record(xhr: any) {
  const r = { xhr, events: [] as string[], progress: [] as string[] }
  xhr.addEventListener('readystatechange', () => r.events.push(`rs${xhr.readyState}`))
  for (const type of types) {
    xhr.addEventListener(type, (e: any) => { r.events.push(type); r.progress.push(`${type} ${e.loaded}/${e.total}`) })
    xhr.upload.addEventListener(type, (e: any) => { r.events.push(`upload:${type}`); r.progress.push(`upload:${type} ${e.loaded}/${e.total}`) })
  }
  return r
}

async function complete(setup: (xhr: any) => void, headers: [string, string][], chunks: (string | Uint8Array)[]) {
  const r = record(new XMLHttpRequest())
  setup(r.xhr)
  await tick()
  const call = calls.at(-1)!
  const res = new FakeResponse(call.url, headers)
  call.resolve(res)
  await tick()
  for (const chunk of chunks) { res.push(chunk); await tick() }
  res.end()
  await tick(5)
  return { ...r, res, call }
}

const URL1 = 'https://example.test/a?x=1'

beforeEach(() => { calls.length = 0 })

describe('XMLHttpRequest lifecycle on mocked native networking', () => {
  it('GET: event order, streaming responseText, headers, final progress', async () => {
    const r = record(new XMLHttpRequest())
    const texts: string[] = []
    r.xhr.addEventListener('readystatechange', () => { if (r.xhr.readyState === 3) texts.push(r.xhr.responseText) })
    r.xhr.open('GET', URL1)
    r.xhr.send()
    await tick()
    expect(calls).toHaveLength(1)
    expect(calls[0]!.url).toBe(URL1)
    expect(calls[0]!.options.method).toBe(RequestMethod.GET)
    const res = new FakeResponse(URL1, [['Content-Type', 'application/json'], ['Set-Cookie', 'a=1'], ['Set-Cookie', 'b=2'], ['Content-Length', '7']])
    calls[0]!.resolve(res)
    await tick()
    expect(r.xhr.readyState).toBe(2)
    expect(r.xhr.status).toBe(200)
    res.push('{"a":')
    await tick()
    expect(r.xhr.readyState).toBe(3)
    res.push('1}')
    res.end()
    await tick(5)
    expect(texts).toEqual(['{"a":', '{"a":1}'])
    expect(r.events.filter((e) => e !== 'progress')).toEqual(['rs1', 'loadstart', 'rs2', 'rs3', 'rs3', 'rs4', 'load', 'loadend'])
    expect(r.events.slice(-4)).toEqual(['progress', 'rs4', 'load', 'loadend'])
    expect(r.progress.slice(-3)).toEqual(['progress 7/7', 'load 7/7', 'loadend 7/7'])
    expect(r.xhr.getAllResponseHeaders()).toContain('set-cookie: a=1, b=2\r\n')
    expect(r.xhr.getResponseHeader('content-type')).toBe('application/json')
    expect(r.xhr.responseURL).toBe(URL1)
  })

  it('decodes UTF-8 split byte by byte without replacement characters', async () => {
    const text = 'naïve €5 🙂 ok'
    const seen: string[] = []
    const bytes = Array.from(new TextEncoder().encode(text), (b) => new Uint8Array([b]))
    const r = await complete((xhr) => {
      xhr.addEventListener('readystatechange', () => { if (xhr.readyState === 3) seen.push(xhr.responseText) })
      xhr.open('GET', URL1)
      xhr.send()
    }, [], bytes)
    expect(r.xhr.responseText).toBe(text)
    expect(seen.some((t) => t.includes('�'))).toBe(false)
  })

  it('POST string: native options, charset correction, upload events', async () => {
    const r = record(new XMLHttpRequest())
    r.xhr.open('post', URL1)
    r.xhr.setRequestHeader('Content-Type', 'application/json; charset=latin1')
    r.xhr.send('é')
    await tick()
    const call = calls[0]!
    expect(call.options.method).toBe(RequestMethod.POST)
    expect(call.options.body).toBe('é')
    expect(call.options.headers['content-type']).toBe('application/json;charset=UTF-8')
    expect(r.events).toEqual(['rs1', 'loadstart', 'upload:loadstart'])
    const res = new FakeResponse(URL1)
    call.resolve(res)
    await tick()
    res.end()
    await tick(5)
    expect(r.events).toEqual(['rs1', 'loadstart', 'upload:loadstart', 'upload:progress', 'upload:load', 'upload:loadend', 'rs2', 'progress', 'rs4', 'load', 'loadend'])
    expect(r.progress.filter((p) => p.startsWith('upload:'))).toEqual(['upload:loadstart 0/2', 'upload:progress 2/2', 'upload:load 2/2', 'upload:loadend 2/2'])
  })

  it('POST network error before a response: upload and request error order', async () => {
    const r = record(new XMLHttpRequest())
    r.xhr.open('POST', URL1)
    r.xhr.send('x')
    await tick()
    calls[0]!.reject(new Error('offline'))
    await tick(5)
    expect(r.events).toEqual(['rs1', 'loadstart', 'upload:loadstart', 'rs4', 'upload:error', 'upload:loadend', 'error', 'loadend'])
    expect(r.xhr.status).toBe(0)
    expect(r.xhr.readyState).toBe(4)
  })

  it('abort() while LOADING cancels natively and ignores later chunks', async () => {
    const r = record(new XMLHttpRequest())
    r.xhr.open('GET', URL1)
    r.xhr.send()
    await tick()
    const res = new FakeResponse(URL1)
    calls[0]!.resolve(res)
    await tick()
    res.push('abc')
    await tick()
    expect(r.xhr.readyState).toBe(3)
    r.xhr.abort()
    expect(r.events.slice(-3)).toEqual(['rs4', 'abort', 'loadend'])
    expect(r.xhr.readyState).toBe(0)
    expect(r.xhr.responseText).toBe('')
    expect(calls[0]!.cancellation.cancelled).toBe(true)
    const count = r.events.length
    res.push('def')
    res.end()
    await tick(80)
    expect(r.events.length).toBe(count)
  })

  it('timeout during the body stream fires timeout and cancels natively', async () => {
    const r = record(new XMLHttpRequest())
    r.xhr.timeout = 40
    r.xhr.open('GET', URL1)
    r.xhr.send()
    await tick()
    const res = new FakeResponse(URL1)
    calls[0]!.resolve(res)
    await tick()
    res.push('abc')
    await tick(100)
    expect(r.events.slice(-3)).toEqual(['rs4', 'timeout', 'loadend'])
    expect(r.xhr.readyState).toBe(4)
    expect(r.xhr.status).toBe(0)
    expect(calls[0]!.cancellation.cancelled).toBe(true)
    expect(r.events.filter((e) => e === 'loadend')).toHaveLength(1)
  })

  it('timeout set after send() is counted from send()', async () => {
    const r = record(new XMLHttpRequest())
    r.xhr.open('GET', URL1)
    r.xhr.send()
    await tick(40)
    r.xhr.timeout = 20
    await tick(10)
    expect(r.events.slice(-2)).toEqual(['timeout', 'loadend'])
  })

  it('open() during a request drops it silently and the new one completes', async () => {
    const r = record(new XMLHttpRequest())
    r.xhr.open('GET', URL1)
    r.xhr.send()
    await tick()
    r.xhr.open('GET', 'https://example.test/second')
    r.xhr.send()
    await tick()
    expect(calls).toHaveLength(2)
    expect(calls[0]!.cancellation.cancelled).toBe(true)
    const stale = new FakeResponse(URL1)
    calls[0]!.resolve(stale)
    stale.push('stale')
    stale.end()
    const res = new FakeResponse('https://example.test/second')
    calls[1]!.resolve(res)
    await tick()
    res.push('fresh')
    res.end()
    await tick(5)
    expect(r.xhr.responseText).toBe('fresh')
    expect(r.events.filter((e) => e === 'abort' || e === 'loadend')).toEqual(['loadend'])
  })

  it('arraybuffer joins chunks exactly', async () => {
    const r = await complete((xhr) => { xhr.responseType = 'arraybuffer'; xhr.open('GET', URL1); xhr.send() }, [], [new Uint8Array([1, 2]), new Uint8Array([3]), new Uint8Array([255, 0])])
    expect(r.xhr.response).toBeInstanceOf(ArrayBuffer)
    expect(Array.from(new Uint8Array(r.xhr.response))).toEqual([1, 2, 3, 255, 0])
  })

  it('blob uses the response Content-Type and json parses joined chunks', async () => {
    const b = await complete((xhr) => { xhr.responseType = 'blob'; xhr.open('GET', URL1); xhr.send() }, [['Content-Type', 'image/png']], [new Uint8Array([0x89, 0x50]), new Uint8Array([0x4e, 0x47])])
    expect(b.xhr.response).toBeInstanceOf(Blob)
    expect(b.xhr.response.type).toBe('image/png')
    expect(Array.from(await b.xhr.response.bytes())).toEqual([0x89, 0x50, 0x4e, 0x47])
    const j = await complete((xhr) => { xhr.responseType = 'json'; xhr.open('GET', URL1); xhr.send() }, [], ['{"a":[1,', '2]}'])
    expect(j.xhr.response).toEqual({ a: [1, 2] })
  })

  it('HEAD reads no body chunk', async () => {
    const r = await complete((xhr) => { xhr.open('HEAD', URL1); xhr.send() }, [], [])
    expect(r.res.reads).toBe(0)
    expect(r.events.slice(-3)).toEqual(['rs4', 'load', 'loadend'])
  })

  it('abort() after DONE resets to UNSENT without events', async () => {
    const r = await complete((xhr) => { xhr.open('GET', URL1); xhr.send() }, [], ['ok'])
    const count = r.events.length
    r.xhr.abort()
    expect(r.events.length).toBe(count)
    expect(r.xhr.readyState).toBe(0)
    expect(r.xhr.status).toBe(0)
  })
})
