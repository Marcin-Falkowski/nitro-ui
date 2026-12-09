import { describe, expect, it } from 'bun:test'
import { Blob as NBlob, File as NFile } from '../src/Blob'
import { normalizeRequestBody } from '../src/RequestBody'

const bytesOf = async (b: NBlob) => Array.from(await b.bytes())
const dec = (v: unknown) => typeof v === 'string' ? v : new TextDecoder().decode(v as ArrayBuffer)

describe('baseline claims', () => {
  it('joins parts in order', async () => {
    const buffer = new Uint8Array([1, 2]).buffer
    const view = new Uint8Array([9, 3, 4, 9]).subarray(1, 3)
    const blob = new NBlob(['a', buffer, view, new NBlob(['b'])])
    expect(await bytesOf(blob)).toEqual([0x61, 1, 2, 3, 4, 0x62])
    expect(blob.size).toBe(6)
  })
  it('normalizes type', () => {
    expect(new NBlob([], { type: 'Text/PLAIN' }).type).toBe('text/plain')
    expect(new NBlob([], { type: 'text/plain\n' }).type).toBe('')
    expect(new NBlob([], { type: 'text/plainé' }).type).toBe('')
  })
  it('slice semantics', async () => {
    const b = new NBlob(['0123456789'], { type: 'text/plain' })
    expect(await b.slice(-5, -2).text()).toBe('567')
    expect(await b.slice(-100, 100).text()).toBe('0123456789')
    expect(b.slice(6, 2).size).toBe(0)
    expect(await b.slice(2, 8).slice(1, 3).text()).toBe('34')
    expect(b.slice().type).toBe('')
  })
  it('File basics', async () => {
    const f = new NFile(['hi'], 'note.txt', { type: 'text/plain', lastModified: 1234 })
    expect(f).toBeInstanceOf(NBlob)
    expect(f.name).toBe('note.txt')
    expect(f.lastModified).toBe(1234)
    expect(Object.prototype.toString.call(f)).toBe('[object File]')
    expect(await f.text()).toBe('hi')
    // @ts-expect-error
    expect(() => new NFile(['x'])).toThrow(TypeError)
  })
})

describe('edge cases', () => {
  it('endings native converts per part, across a part boundary', async () => {
    expect(await new NBlob(['a\r', '\nb'], { endings: 'native' }).text()).toBe('a\n\nb')
  })
  it('single ArrayBuffer / DataView part is copied', async () => {
    const ab = new Uint8Array([1, 2, 3]).buffer
    const b1 = new NBlob([ab])
    const dv = new DataView(new Uint8Array([7, 8, 9, 10]).buffer, 1, 2)
    const b2 = new NBlob([dv])
    new Uint8Array(ab)[0] = 42
    new Uint8Array(dv.buffer)[1] = 42
    expect(await bytesOf(b1)).toEqual([1, 2, 3])
    expect(await bytesOf(b2)).toEqual([8, 9])
  })
  it('arrayBuffer() of a slice is exactly the slice', async () => {
    const s = new NBlob(['0123456789']).slice(2, 5)
    const buf = await s.arrayBuffer()
    expect(buf.byteLength).toBe(3)
    expect(dec(buf)).toBe('234')
    const wrapped = new NBlob([s])
    expect((await wrapped.arrayBuffer()).byteLength).toBe(3)
    expect(await new NBlob([s, new NBlob(['0123456789']).slice(0, 1)]).text()).toBe('2340')
  })
  it('stream chunk is a copy', async () => {
    const b = new NBlob(['abc'])
    const { value } = await b.stream().getReader().read()
    value![0] = 0
    expect(await b.text()).toBe('abc')
  })
  it('slice with NaN / Infinity', async () => {
    const b = new NBlob(['0123456789'])
    expect(await b.slice(NaN, Infinity).text()).toBe('0123456789')
    expect(await b.slice(-Infinity, 3).text()).toBe('012')
    expect(await b.slice(3, -Infinity).text()).toBe('')
  })
  it('generator parts and string-as-parts rejection', async () => {
    function* g() { yield 'x'; yield new Uint8Array([0x79]) }
    expect(await new NBlob(g()).text()).toBe('xy')
    // @ts-expect-error
    expect(() => new NBlob('abc')).toThrow(TypeError)
  })
  it('File lastModified conversions', () => {
    expect(new NFile([], 'a', { lastModified: new Date(5000) as unknown as number }).lastModified).toBe(5000)
    expect(new NFile([], 'a', { lastModified: NaN }).lastModified).toBe(0)
  })
  it('subclass works', async () => {
    class My extends NBlob {}
    const m = new My(['hey'])
    expect(await m.slice(1).text()).toBe('ey')
  })
  it('[probe] fractional slice index matches Bun native Blob', async () => {
    const native = await new Blob(['0123456789']).slice(1.7, 4.5).text()
    const ours = await new NBlob(['0123456789']).slice(1.7, 4.5).text()
    console.log('fractional slice native=%j ours=%j', native, ours)
    expect(ours).toBe(native)
  })
  it('[probe] foreign Blob part (Bun native Blob) contributes its bytes', async () => {
    const ours = await new NBlob([new Blob(['abc']) as unknown as NBlob]).text()
    console.log('foreign blob part ->', JSON.stringify(ours))
    expect(ours).toBe('abc')
  })
  it('[probe] invalid endings value throws TypeError (WebIDL enum)', () => {
    // @ts-expect-error
    expect(() => new NBlob([], { endings: 'bogus' })).toThrow(TypeError)
  })
})

describe('fetch body normalization', () => {
  it('Blob body uses its bytes and type', async () => {
    const blob = new NBlob(['a,b\n', new Uint8Array([1, 2])], { type: 'text/csv' })
    const r = await normalizeRequestBody(blob)
    expect(r.contentType).toBe('text/csv')
    expect(Array.from(new Uint8Array(r.body as ArrayBuffer))).toEqual([0x61, 0x2c, 0x62, 0x0a, 1, 2])
  })
  it('File slice body has only the slice bytes', async () => {
    const f = new NFile(['hello world'], 'g.txt', { type: 'text/plain' })
    const r = await normalizeRequestBody(f.slice(6))
    expect((r.body as ArrayBuffer).byteLength).toBe(5)
    expect(dec(r.body)).toBe('world')
    console.log('untyped slice contentType ->', r.contentType)
  })
  it('File and Blob inside FormData-like', async () => {
    const entries: [string, unknown][] = [['f', new NFile(['hi'], 'note.txt', { type: 'Text/Plain' })], ['b', new NBlob(['yo'])]]
    const form = { append() {}, forEach(cb: (v: any, n: string) => void) { for (const [n, v] of entries) cb(v, n) } }
    const r = await normalizeRequestBody(form as any)
    const parts = r.bodyFormData!
    expect(parts[0]).toMatchObject({ name: 'f', fileName: 'note.txt', mimeType: 'text/plain' })
    expect(dec(parts[0]!.bytes)).toBe('hi')
    expect(parts[1]).toMatchObject({ name: 'b', fileName: 'blob', mimeType: 'application/octet-stream' })
    expect(dec(parts[1]!.bytes)).toBe('yo')
  })
})
