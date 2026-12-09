import { test, expect, mock } from 'bun:test'

mock.module('./src/specs/FetchCancellation.nitro', () => ({ FetchCancellation: class { cancel() {} } }))
mock.module('./src/index', () => ({ Networking: {}, RequestMethod: {} }))

const { Response } = await import('./src/Response')
const { Request } = await import('./src/Request')
const { FormData } = await import('./src/FormData')
const { Blob, File } = await import('./src/Blob')

test('formData roundtrip with file and tricky names', async () => {
  const f = new FormData()
  f.append('a"b', 'line1\nline2')
  f.append('f', new File([new Uint8Array([0, 1, 2, 255])], 'x"y.bin', { type: 'application/octet-stream' }))
  f.append('t', 'x'); f.append('t', 'y')
  const r = new Request('http://x.test/', { method: 'POST', body: f })
  const ct = r.headers.get('content-type')!
  expect(ct).toContain('multipart/form-data; boundary=')
  const bytes = new Uint8Array(await r.arrayBuffer())
  const back = await new Response(bytes, { headers: { 'content-type': ct } }).formData()
  expect(back.get('a"b')).toBe('line1\r\nline2')
  const file = back.get('f') as any
  expect(file.name).toBe('x"y.bin')
  expect(Array.from(new Uint8Array(await file.arrayBuffer()))).toEqual([0, 1, 2, 255])
  expect(back.getAll('t')).toEqual(['x', 'y'])
})

test('clone and consumed', async () => {
  const r = new Response('hello')
  const c = r.clone()
  expect(await r.text()).toBe('hello')
  expect(r.bodyUsed).toBe(true)
  expect(await c.text()).toBe('hello')
  await expect(r.text()).rejects.toThrow()
  const s = new Response(new Blob(['abc']).stream() as any)
  const s2 = s.clone()
  expect(await s.text()).toBe('abc')
  expect(await s2.text()).toBe('abc')
})

test('static helpers and stream reading', async () => {
  const j = Response.json({ a: 1 }, { status: 201 })
  expect(j.status).toBe(201)
  expect(await j.json()).toEqual({ a: 1 })
  expect(Response.redirect('http://a.test/', 301).headers.get('location')).toBe('http://a.test/')
  expect(() => Response.redirect('http://a.test/', 200)).toThrow(RangeError)
  expect(Response.error().type).toBe('error')
  expect(() => new Response('x', { status: 204 })).toThrow(TypeError)
  let total = 0
  const reader = new Response('héllo').body!.getReader()
  for (;;) { const { done, value } = await reader.read(); if (done) break; total += value!.length }
  expect(total).toBe(6)
  expect(await new Blob(['hello world']).slice(-5).text()).toBe('world')
  expect(() => new Request('http://x/', { method: 'GET', body: 'x' })).toThrow(TypeError)
  const r2 = new Request('http://x/', { method: 'POST', body: 'x' })
  new Request(r2)
  expect(r2.bodyUsed).toBe(true)
})
