import { describe, expect, it } from 'nitro-ui-harness'
import { WebSocket } from 'nitro-networking'
import { WS_BASE } from './testServer'

const TIMEOUT_MS = 10_000

function withTimeout<T>(promise: Promise<T>, label: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timeout: ${label}`)), TIMEOUT_MS)
    promise.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (error) => {
        clearTimeout(timer)
        reject(error)
      },
    )
  })
}

function waitForOpen(url: string, protocols?: string[]): Promise<WebSocket> {
  return withTimeout(new Promise<WebSocket>((resolve, reject) => {
    const socket = new WebSocket(url, protocols)
    const subs = [
      socket.addOnOpenedListener(() => {
        subs.forEach((sub) => sub.remove())
        resolve(socket)
      }),
      socket.addOnErrorListener((error) => {
        subs.forEach((sub) => sub.remove())
        reject(new Error(error.message))
      }),
    ]
  }), `open ${url}`)
}

function waitForFailure(url: string, protocols: string[]): Promise<{ opened: boolean; closed: boolean; errors: string[] }> {
  return withTimeout(new Promise((resolve) => {
    const socket = new WebSocket(url, protocols)
    let opened = false
    let closed = false
    const errors: string[] = []
    const subs = [
      socket.addOnOpenedListener(() => {
        opened = true
      }),
      socket.addOnErrorListener((error) => {
        errors.push(error.message)
        maybeResolve()
      }),
      socket.addOnClosedListener(() => {
        closed = true
        maybeResolve()
      }),
    ]
    function maybeResolve() {
      if (closed && errors.length > 0) {
        subs.forEach((sub) => sub.remove())
        resolve({ opened, closed, errors })
      }
    }
  }), `failure ${url}`)
}

describe('WebSocket subprotocols', () => {
  it('opens when server selects an offered protocol and exposes selectedProtocol', async () => {
    const socket = await waitForOpen(`${WS_BASE}/ws/select-subprotocol?protocol=chat.v2`, ['chat.v2', 'chat.v1'])
    expect(socket.selectedProtocol).toBe('chat.v2')
    socket.close()
  })

  it('fails when server selects none of the offered protocols', async () => {
    const result = await waitForFailure(`${WS_BASE}/ws/select-subprotocol`, ['chat.v2', 'chat.v1'])
    expect(result.opened).toBe(false)
    expect(result.closed).toBe(true)
    expect(result.errors.some((message) => message.includes('did not select any of the requested WebSocket subprotocols'))).toBe(true)
  })

  it('throws for empty, duplicate, and non-token protocols', () => {
    expect(() => new WebSocket(`${WS_BASE}/ws/echo`, [''])).toThrow('Invalid WebSocket subprotocol')
    expect(() => new WebSocket(`${WS_BASE}/ws/echo`, ['chat.v1', 'chat.v1'])).toThrow('Duplicate WebSocket subprotocol')
    expect(() => new WebSocket(`${WS_BASE}/ws/echo`, ['bad protocol'])).toThrow('Invalid WebSocket subprotocol')
  })
})
