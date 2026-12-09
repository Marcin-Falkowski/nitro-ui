import { test, expect, mock } from 'bun:test'

mock.module('./src/specs/FetchCancellation.nitro', () => ({ FetchCancellation: class { cancel() {} } }))
mock.module('./src/index', () => ({ Networking: {}, RequestMethod: {} }))

const { Response } = await import('./src/Response')
const { Request } = await import('./src/Request')
const { FormData } = await import('./src/FormData')
const { Blob, File } = await import('./src/Blob')
const { TextEncoderStream, TextDecoderStream } = await import('./src/TextStreams')
const { normalizeRequestBody } = await import('./src/RequestBody')
const { ReadableStream } = await import('web-streams-polyfill')

async function collect(stream: any): Promise<any[]> {
  const out: any[] = []
  const r = stream.getReader()
  for (;;) { const { done, value } = await r.read(); if (done) break; out.push(value) }
  return out
}

test('TextEncoderStream joins a surrogate pair split across chunks', async () => {
  const s = new TextEncoderStream()
  const w = s.writable.getWriter()
  const p = collect(s.readable)
  await w.write('a\uD83D'); await w.write('\uDE42b'); await w.close()
  const bytes = (await p).flatMap((c: Uint8Array) => Array.from(c))
  expect(bytes).toEqual([0x61, 0xf0, 0x9f, 0x99, 0x82, 0x62])
})

test('TextDecoderStream decodes a code point split across chunks', async () => {
  const s = new TextDecoderStream()
  const w = s.writable.getWriter()
  const p = collect(s.readable)
  await w.write(new Uint8Array([0x68, 0xc3])); await w.write(new Uint8Array([0xa9])); await w.close()
  expect((await p).join('')).toBe('hé')
})

test('URLSearchParams body sets content-type and parses with formData()', async () => {
  const r = new Request('http://x.test/', { method: 'POST', body: new URLSearchParams('a=1&b=two+words&a=3') as any })
  expect(r.headers.get('content-type')).toBe('application/x-www-form-urlencoded;charset=UTF-8')
  const f = await r.formData()
  expect(f.getAll('a')).toEqual(['1', '3'])
  expect(f.get('b')).toBe('two words')
})

test('empty file and empty string multipart parts round trip', async () => {
  const f = new FormData()
  f.append('empty', '')
  f.append('file', new File([], 'e.txt', { type: 'text/plain' }))
  f.append('blob', new Blob(['zz']))
  const r = new Response(f)
  const ct = r.headers.get('content-type')!
  const bytes = await r.bytes()
  const back = await new Response(bytes, { headers: { 'content-type': ct } }).formData()
  expect(back.get('empty')).toBe('')
  const file = back.get('file') as any
  expect(file.name).toBe('e.txt')
  expect(file.size).toBe(0)
  expect((back.get('blob') as any).name).toBe('blob')
  expect(await (back.get('blob') as any).text()).toBe('zz')
})

test('bodyUsed stays true after a caller stream is read and its lock released', async () => {
  const stream = new ReadableStream({ start(c: any) { c.enqueue(new Uint8Array([104, 105])); c.close() } })
  const r = new Response(stream as any)
  const reader = r.body!.getReader()
  while (!(await reader.read()).done) {}
  reader.releaseLock()
  expect(r.bodyUsed).toBe(true)
  await expect(r.text()).rejects.toThrow(TypeError)
})

test('Request with a stream body can be cloned and both read', async () => {
  const stream = new ReadableStream({ start(c: any) { c.enqueue(new TextEncoder().encode('abc')); c.close() } })
  const r = new Request('http://x.test/', { method: 'POST', body: stream as any })
  const c = r.clone()
  expect(await c.text()).toBe('abc')
  expect(await r.text()).toBe('abc')
})

test('runtime FormData with File normalizes for native networking with bytes', async () => {
  const f = new FormData()
  f.append('k', 'v')
  f.append('f', new File([new Uint8Array([1, 2, 3])], 'a.bin', { type: 'application/x-test' }))
  const n: any = await normalizeRequestBody(f as any)
  expect(n.bodyFormData.length).toBe(2)
  expect(n.bodyFormData[0]).toEqual({ name: 'k', value: 'v' })
  expect(n.bodyFormData[1].fileName).toBe('a.bin')
  expect(n.bodyFormData[1].mimeType).toBe('application/x-test')
  expect(Array.from(new Uint8Array(n.bodyFormData[1].bytes))).toEqual([1, 2, 3])
})

test('stream body is normalized into a complete ArrayBuffer', async () => {
  const stream = new ReadableStream({ start(c: any) { c.enqueue(new Uint8Array([1])); c.enqueue(new Uint8Array([2, 3])); c.close() } })
  const n: any = await normalizeRequestBody(stream as any)
  expect(Array.from(new Uint8Array(n.body))).toEqual([1, 2, 3])
})
