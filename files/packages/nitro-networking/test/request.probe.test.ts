import { describe, expect, it, mock } from 'bun:test'

mock.module('../src/specs/FetchCancellation.nitro', () => ({
  FetchCancellation: class { cancelled = false; cancel() { this.cancelled = true } },
}))

const { ReadableStream } = await import('web-streams-polyfill')
const { Request } = await import('../src/Request')

const enc = (s: string) => new TextEncoder().encode(s)

describe('Request with stream body consumed via for await', () => {
  it('bodyUsed true and new Request(req) throws', async () => {
    const stream = new ReadableStream<Uint8Array>({ start(c) { c.enqueue(enc('payload')); c.close() } })
    const req = new Request('https://example.com/', { method: 'POST', body: stream as any })
    for await (const _ of req.body as any) {}
    console.log('PROBE request bodyUsed=', req.bodyUsed)
    expect(req.bodyUsed).toBe(true)
    let threw: unknown = null
    try { new Request(req) } catch (e) { threw = e }
    console.log('PROBE new Request(consumed) threw=', threw instanceof Error ? threw.name : String(threw))
    expect(threw).toBeInstanceOf(TypeError)
  })

  it('control: string body Request copy after text() throws', async () => {
    const req = new Request('https://example.com/', { method: 'POST', body: 'x' })
    await req.text()
    expect(() => new Request(req)).toThrow(TypeError)
  })
})
