import { describe, expect, it } from 'bun:test'
import { ReadableStream } from 'web-streams-polyfill'
import { TextDecoderStream, TextEncoderStream } from '../src/TextStreams'

function streamOf<T>(chunks: readonly T[]): any {
  return new ReadableStream<T>({
    start(c) { for (const x of chunks) c.enqueue(x); c.close() },
  })
}
async function readAll(stream: any): Promise<any[]> {
  const out: any[] = []
  const r = stream.getReader()
  for (;;) { const { done, value } = await r.read(); if (done) return out; out.push(value) }
}
async function encodeBytes(chunks: unknown[]): Promise<number[]> {
  const out = await readAll(streamOf(chunks).pipeThrough(new TextEncoderStream() as any))
  return out.flatMap((c: Uint8Array) => Array.from(c))
}
async function decodeText(chunks: unknown[], label?: string, opts?: any): Promise<string> {
  const out = await readAll(streamOf(chunks).pipeThrough(new TextDecoderStream(label, opts) as any))
  return out.join('')
}

describe('TextEncoderStream', () => {
  it('reported: joins surrogate pair split across chunks', async () => {
    expect(await encodeBytes(['a\ud83d', '\ude00'])).toEqual([0x61, 0xf0, 0x9f, 0x98, 0x80])
  })
  it('high surrogate followed by a non-surrogate chunk becomes U+FFFD then the text', async () => {
    expect(await encodeBytes(['\ud83d', 'x'])).toEqual([0xef, 0xbf, 0xbd, 0x78])
  })
  it('empty chunks between the halves keep the pending surrogate', async () => {
    expect(await encodeBytes(['\ud83d', '', '', '\ude00'])).toEqual([0xf0, 0x9f, 0x98, 0x80])
  })
  it('two high surrogates then a low one', async () => {
    expect(await encodeBytes(['\ud83d\ud83d', '\ude00'])).toEqual([0xef, 0xbf, 0xbd, 0xf0, 0x9f, 0x98, 0x80])
  })
  it('lone low surrogate becomes U+FFFD', async () => {
    expect(await encodeBytes(['\ude00', 'a'])).toEqual([0xef, 0xbf, 0xbd, 0x61])
  })
  it('non-string chunk is converted with String()', async () => {
    expect(await encodeBytes([123 as any])).toEqual([0x31, 0x32, 0x33])
  })
  it('empty string chunks produce no output chunks', async () => {
    const out = await readAll(streamOf(['', 'a', '']).pipeThrough(new TextEncoderStream() as any))
    expect(out.length).toBe(1)
  })
  it('trailing lone high surrogate at flush becomes U+FFFD', async () => {
    expect(await encodeBytes(['ab\ud83d'])).toEqual([0x61, 0x62, 0xef, 0xbf, 0xbd])
  })
})

describe('TextDecoderStream', () => {
  it('reported: split euro sign', async () => {
    expect(await decodeText([new Uint8Array([0x61, 0xe2]), new Uint8Array([0x82, 0xac, 0x62])])).toBe('a€b')
  })
  it('incomplete sequence at end flushes U+FFFD', async () => {
    expect(await decodeText([new Uint8Array([0x61, 0xe2, 0x82])])).toBe('a�')
  })
  it('4-byte char split byte by byte', async () => {
    const bytes = [0xf0, 0x9f, 0x98, 0x80].map((b) => new Uint8Array([b]))
    expect(await decodeText(bytes)).toBe('\u{1f600}')
  })
  it('BOM split across chunks is stripped by default', async () => {
    expect(await decodeText([new Uint8Array([0xef]), new Uint8Array([0xbb, 0xbf, 0x61])])).toBe('a')
  })
  it('BOM kept with ignoreBOM', async () => {
    expect(await decodeText([new Uint8Array([0xef, 0xbb, 0xbf, 0x61])], 'utf-8', { ignoreBOM: true })).toBe('﻿a')
  })
  it('accepts ArrayBuffer and DataView chunks', async () => {
    const ab = new Uint8Array([0x68, 0x69]).buffer
    const dv = new DataView(new Uint8Array([0x00, 0x21, 0x00]).buffer, 1, 1)
    expect(await decodeText([ab, dv])).toBe('hi!')
  })
  it('fatal mode errors the stream with TypeError on invalid bytes', async () => {
    let err: unknown
    try { await decodeText([new Uint8Array([0x61, 0xff])], 'utf-8', { fatal: true }) } catch (e) { err = e }
    expect(err).toBeInstanceOf(TypeError)
  })
  it('fatal mode errors on incomplete sequence at flush', async () => {
    let err: unknown
    try { await decodeText([new Uint8Array([0xe2, 0x82])], 'utf-8', { fatal: true }) } catch (e) { err = e }
    expect(err).toBeInstanceOf(TypeError)
  })
  it('non-bytes chunk errors with TypeError', async () => {
    let err: unknown
    try { await decodeText(['text']) } catch (e) { err = e }
    expect(err).toBeInstanceOf(TypeError)
  })
  it('label is normalized', () => {
    expect(new TextDecoderStream('UTF8').encoding).toBe('utf-8')
    expect(Object.prototype.toString.call(new TextDecoderStream())).toBe('[object TextDecoderStream]')
  })
})
