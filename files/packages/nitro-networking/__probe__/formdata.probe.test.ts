import { describe, expect, it } from 'bun:test'
import { FormData } from '../src/FormData'
import { Blob, File } from '../src/Blob'
import { normalizeRequestBody } from '../src/RequestBody'

async function parts(form: FormData): Promise<any[]> {
  const result: any = await normalizeRequestBody(form as any)
  expect(result.body).toBeUndefined()
  expect(result.contentType).toBeUndefined()
  return result.bodyFormData.map((p: any) => ({ ...p, bytes: p.bytes === undefined ? undefined : new TextDecoder().decode(new Uint8Array(p.bytes)) }))
}

describe('FormData -> normalizeRequestBody', () => {
  it('mixed entries keep order and file metadata', async () => {
    const form = new FormData()
    form.append('caption', 'hi')
    form.append('file', new File(['file body'], 'notes.txt', { type: 'text/plain' }))
    form.append('raw', new Blob(['raw']))
    form.append('photo', { uri: 'file:///tmp/p.jpg', name: 'p.jpg', type: 'image/jpeg' })
    form.append('caption', 'second')
    form.append('renamed', new Blob(['zz'], { type: 'image/png' }), 'z.png')
    const out = await parts(form)
    console.log('PARTS', JSON.stringify(out))
    expect(out).toEqual([
      { name: 'caption', value: 'hi' },
      { name: 'file', fileName: 'notes.txt', mimeType: 'text/plain', bytes: 'file body' },
      { name: 'raw', fileName: 'blob', mimeType: 'application/octet-stream', bytes: 'raw' },
      { name: 'photo', fileName: 'p.jpg', mimeType: 'image/jpeg', fileUri: 'file:///tmp/p.jpg', bytes: undefined },
      { name: 'caption', value: 'second' },
      { name: 'renamed', fileName: 'z.png', mimeType: 'image/png', bytes: 'zz' },
    ])
  })

  it('string-only form is synchronous and normalizes newlines and escapes names', async () => {
    const form = new FormData()
    form.append('a"b\nc', 'x\ny\r\nz\rw')
    const result: any = normalizeRequestBody(form as any)
    expect(result instanceof Promise).toBe(false)
    expect(result.bodyFormData).toEqual([{ name: 'a%22b%0D%0Ac', value: 'x\r\ny\r\nz\r\nw' }])
  })

  it('fileUri/fileName/mimeType reference form', async () => {
    const form = new FormData()
    form.append('doc', { fileUri: 'file:///d.pdf', fileName: 'd.pdf', mimeType: 'application/pdf' })
    const out = await parts(form)
    expect(out).toEqual([{ name: 'doc', fileName: 'd.pdf', mimeType: 'application/pdf', fileUri: 'file:///d.pdf', bytes: undefined }])
  })

  it('empty form encodes to zero parts', async () => {
    const result: any = normalizeRequestBody(new FormData() as any)
    expect(result).toEqual({ bodyFormData: [] })
  })
})

describe('FormData API edges', () => {
  it('String-converts null/undefined/objects and names', () => {
    const form = new FormData()
    form.append('n', null as any)
    form.append('u', undefined as any)
    form.append('o', { a: 1 } as any)
    form.append(7 as any, 'seven')
    expect(Array.from(form.entries())).toEqual([['n', 'null'], ['u', 'undefined'], ['o', '[object Object]'], ['7', 'seven']])
  })

  it('forEach honours thisArg', () => {
    const form = new FormData()
    form.append('a', '1')
    const self = { tag: 1 }
    let seen: unknown
    form.forEach(function (this: unknown) { seen = this }, self)
    expect(seen).toBe(self)
  })

  it('set/delete/has on more cases', () => {
    const form = new FormData()
    form.set('x', '1')
    form.append('y', '2')
    form.set('x', '3')
    expect(Array.from(form)).toEqual([['x', '3'], ['y', '2']])
    form.delete('nope')
    expect(form.has('y')).toBe(true)
    form.delete('y')
    expect(form.has('y')).toBe(false)
    expect(() => (form as any).set('a')).toThrow(TypeError)
    expect(() => (form as any).delete()).toThrow(TypeError)
  })

  it('File without filename kept; with empty filename renamed to empty', () => {
    const form = new FormData()
    const f = new File(['q'], 'q.txt')
    form.append('f', f, undefined)
    expect(form.get('f')).toBe(f)
    form.set('g', new Blob(['b']), '')
    const g = form.get('g') as File
    expect(g instanceof File).toBe(true)
    expect(g.name).toBe('')
  })

  it('constructor with null throws, with undefined does not', () => {
    expect(() => new FormData(undefined)).not.toThrow()
    expect(() => new (FormData as any)(null)).toThrow(TypeError)
  })

  it('toStringTag and iterator identity', () => {
    const form = new FormData()
    expect(String(form)).toBe('[object FormData]')
    expect(typeof form[Symbol.iterator]().next).toBe('function')
  })
})
