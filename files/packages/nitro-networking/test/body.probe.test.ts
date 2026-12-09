import { describe, expect, it } from 'bun:test'
import { ReadableStream } from 'web-streams-polyfill'
import { Response } from '../src/Response'

const enc = (s: string) => new TextEncoder().encode(s)
function streamOf(chunks: Uint8Array[]) {
  return new ReadableStream<Uint8Array>({
    start(c) { for (const x of chunks) c.enqueue(x); c.close() },
  })
}
async function rejection(p: Promise<unknown>): Promise<unknown> {
  try { const v = await p; return { resolved: v } } catch (e) { return e }
}

describe('control: string body', () => {
  it('string body read fully via reader + releaseLock -> bodyUsed true, text() rejects', async () => {
    const r = new Response('hello')
    const reader = r.body!.getReader()
    while (!(await reader.read()).done) {}
    reader.releaseLock()
    console.log('PROBE control string bodyUsed=', r.bodyUsed)
    expect(r.bodyUsed).toBe(true)
    expect(await rejection(r.text())).toBeInstanceOf(TypeError)
  })
})

describe('stream body consumed then lock released', () => {
  it('reader read to end + releaseLock -> bodyUsed true', async () => {
    const r = new Response(streamOf([enc('ab'), enc('c')]))
    const reader = r.body!.getReader()
    while (!(await reader.read()).done) {}
    reader.releaseLock()
    console.log('PROBE reader+release bodyUsed=', r.bodyUsed)
    expect(r.bodyUsed).toBe(true)
  })

  it('reader read to end + releaseLock -> text() rejects with TypeError', async () => {
    const r = new Response(streamOf([enc('ab'), enc('c')]))
    const reader = r.body!.getReader()
    while (!(await reader.read()).done) {}
    reader.releaseLock()
    const out = await rejection(r.text())
    console.log('PROBE text() after consumed stream ->', JSON.stringify(out instanceof Error ? out.name : out))
    expect(out).toBeInstanceOf(TypeError)
  })

  it('for await over body -> bodyUsed true', async () => {
    const r = new Response(streamOf([enc('ab'), enc('c')]))
    let n = 0
    for await (const chunk of r.body as any) n += (chunk as Uint8Array).byteLength
    expect(n).toBe(3)
    console.log('PROBE for-await bodyUsed=', r.bodyUsed)
    expect(r.bodyUsed).toBe(true)
  })

  it('clone() after body consumed via for await throws TypeError', async () => {
    const r = new Response(streamOf([enc('x')]))
    for await (const _ of r.body as any) {}
    let threw: unknown = null
    try { r.clone() } catch (e) { threw = e }
    console.log('PROBE clone after for-await threw=', threw instanceof Error ? threw.name : String(threw))
    expect(threw).toBeInstanceOf(TypeError)
  })
})

describe('multipart parsing', () => {
  it('a value containing --boundary not at line start parses', async () => {
    const body = '--XYZ\r\nContent-Disposition: form-data; name="a"\r\n\r\nx--XYZy\r\n--XYZ--\r\n'
    const r = new Response(body, { headers: { 'Content-Type': 'multipart/form-data; boundary=XYZ' } })
    const out = await rejection(r.formData())
    if (out instanceof Error) console.log('PROBE multipart error:', out.name, out.message)
    expect(out).not.toBeInstanceOf(Error)
    expect((out as any).get('a')).toBe('x--XYZy')
  })
})
