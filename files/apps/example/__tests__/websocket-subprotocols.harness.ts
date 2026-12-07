import { describe, expect, it } from 'nitro-ui-harness'
import { WebSocket } from 'nitro-networking'
import { WS_BASE } from './testServer'

const TIMEOUT_MS = 10_000

function withTimeout<T>(promise: Promise<T>, ms = TIMEOUT_MS, label = 'operation'): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timeout: ${label} did not complete in ${ms}ms`)), ms)
    promise.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (error: unknown) => {
        clearTimeout(timer)
        reject(error)
      },
    )
  })
}

function waitForOpen(url: string, protocols?: string[]): Promise<WebSocket> {
  return withTimeout(new Promise<WebSocket>((resolve, reject) => {
    const socket = new WebSocket(url, protocols)
    const subscriptions = [
      socket.addOnOpenedListener(() => {
        subscriptions.forEach((subscription) => subscription.remove())
        resolve(socket)
      }),
      socket.addOnErrorListener((error) => {
        subscriptions.forEach((subscription) => subscription.remove())
        reject(new Error(error.message))
      }),
    ]
  }), TIMEOUT_MS, `connecting to ${url}`)
}

function waitForTerminalFailure(url: string, protocols: string[]): Promise<{ errors: string[]; opened: boolean; closed: boolean }> {
  return withTimeout(new Promise((resolve) => {
    const socket = new WebSocket(url, protocols)
    const errors: string[] = []
    let opened = false
    let closed = false
    let settled = false
    const maybeResolve = () => {
      if (!settled && closed && errors.length > 0) {
        settled = true
        subscriptions.forEach((subscription) => subscription.remove())
        resolve({ errors, opened, closed })
      }
    }
    const subscriptions = [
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
  }), TIMEOUT_MS, `failing to connect to ${url}`)
}

describe('WebSocket - Subprotocols', () => {
  it('opens when the server selects an offered protocol and exposes selectedProtocol', async () => {
    const socket = await waitForOpen(`${WS_BASE}/ws/select-subprotocol?protocol=chat.v2`, ['chat.v2', 'chat.v1'])
    expect(socket.selectedProtocol).toBe('chat.v2')
    socket.close()
  })

  it('fails when the server selects none of the offered protocols', async () => {
    const result = await waitForTerminalFailure(`${WS_BASE}/ws/select-subprotocol`, ['chat.v2', 'chat.v1'])
    expect(result.opened).toBe(false)
    expect(result.closed).toBe(true)
    expect(result.errors.some((message) => message.includes('did not select any of the requested WebSocket subprotocols'))).toBe(true)
  })

  it('throws for an empty subprotocol', () => {
    expect(() => new WebSocket(`${WS_BASE}/ws/echo`, [''])).toThrow('Invalid WebSocket subprotocol')
  })

  it('throws for duplicate subprotocols', () => {
    expect(() => new WebSocket(`${WS_BASE}/ws/echo`, ['chat.v1', 'chat.v1'])).toThrow('Duplicate WebSocket subprotocol')
  })

  it('throws for a non-token subprotocol', () => {
    expect(() => new WebSocket(`${WS_BASE}/ws/echo`, ['bad protocol'])).toThrow('Invalid WebSocket subprotocol')
  })
})
