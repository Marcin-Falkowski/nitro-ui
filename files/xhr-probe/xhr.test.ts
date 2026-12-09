import { expect, mock, test } from 'bun:test'
import { resolve } from 'node:path'

const src = resolve(import.meta.dir, '../packages/nitro-networking/src')

class FakeCancellation { cancelled = false; cancel() { this.cancelled = true } }
mock.module(`${src}/specs/FetchCancellation.nitro.ts`, () => ({ FetchCancellation: FakeCancellation }))
const RequestMethod = { GET: 0, HEAD: 1, POST: 2, PUT: 3, PATCH: 4, DELETE: 5, OPTIONS: 6 }
mock.module(`${src}/specs/Networking.nitro.ts`, () => ({ RequestMethod }))
mock.module(`${src}/Body.ts`, () => ({ extractBody: (body: unknown) => ({ contentType: 'text/plain;charset=UTF-8', source: { requestBody: () => body } }) }))
mock.module(`${src}/Blob.ts`, () => ({ blobFromBytes: (b: Uint8Array, type: string) => new Blob([b], { type }) }))
mock.module(`${src}/Networking.ts`, () => ({
  Networking: {
    fetch: async (url: string) => {
      const chunks: (ArrayBuffer | undefined)[] = [new TextEncoder().encode('hello').buffer as ArrayBuffer]
      return {
        status: 200, statusText: 'OK', url,
        headerEntries: [{ name: 'Content-Length', value: '5' }, { name: 'Content-Type', value: 'text/plain' }],
        readBodyChunk: async () => chunks.shift(),
      }
    },
  },
}))

const { XMLHttpRequest } = await import(`${src}/XMLHttpRequest.ts`)

const types = ['loadstart', 'progress', 'load', 'loadend', 'abort', 'error', 'timeout']

function run(setup: (xhr: any) => void): Promise<{ xhr: any, events: string[] }> {
  return new Promise((res) => {
    const xhr = new XMLHttpRequest()
    const events: string[] = []
    xhr.addEventListener('readystatechange', () => events.push(`rs${xhr.readyState}`))
    for (const t of types) {
      xhr.addEventListener(t, () => events.push(t))
      xhr.upload.addEventListener(t, () => events.push(`upload:${t}`))
    }
    setup(xhr)
    setTimeout(() => res({ xhr, events }), 300)
  })
}

test('control: plain GET completes', async () => {
  const { xhr, events } = await run((xhr) => { xhr.open('GET', 'https://example.test/a'); xhr.send() })
  console.log('control events:', JSON.stringify(events))
  expect(events.slice(-4)).toEqual(['progress', 'rs4', 'load', 'loadend'])
  expect(xhr.readyState).toBe(4)
  expect(xhr.responseText).toBe('hello')
})

test('abort() from the final progress listener fires no load afterwards', async () => {
  const { xhr, events } = await run((xhr) => {
    xhr.addEventListener('progress', () => xhr.abort(), { once: true })
    xhr.open('GET', 'https://example.test/a'); xhr.send()
  })
  console.log('abort-in-final-progress events:', JSON.stringify(events), 'readyState', xhr.readyState)
  expect(events.slice(events.indexOf('progress'))).toEqual(['progress', 'rs4', 'abort', 'loadend'])
  expect(xhr.readyState).toBe(0)
})

test('open() from the final progress listener leaves the new request OPENED and sendable', async () => {
  let sendError = 'none'
  const { xhr, events } = await run((xhr) => {
    xhr.addEventListener('progress', () => xhr.open('GET', 'https://example.test/second'), { once: true })
    xhr.open('GET', 'https://example.test/a'); xhr.send()
  })
  console.log('open-in-final-progress events:', JSON.stringify(events), 'readyState', xhr.readyState)
  try { xhr.send() } catch (e: any) { sendError = e.name }
  console.log('send() after reopen:', sendError)
  expect(xhr.readyState === 1 ? 'OPENED' : `state ${xhr.readyState}`).toBe('OPENED')
  expect(sendError).toBe('none')
})

test('open() from a POST loadstart listener fires no upload loadstart', async () => {
  const { events } = await run((xhr) => {
    xhr.addEventListener('loadstart', () => xhr.open('POST', 'https://example.test/second'), { once: true })
    xhr.open('POST', 'https://example.test/a'); xhr.send('x')
  })
  console.log('open-in-loadstart events:', JSON.stringify(events))
  expect(events).not.toContain('upload:loadstart')
})
