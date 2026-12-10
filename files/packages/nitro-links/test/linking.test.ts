import { expect, mock, test } from 'bun:test'
import { join } from 'node:path'

const calls: Array<((url: string) => void) | undefined> = []
mock.module(join(import.meta.dir, '../src/specs/Linking.nitro.ts'), () => ({
  Linking: {
    openURL: async (_url: string) => {},
    setOnURL: (fn?: (url: string) => void) => {
      calls.push(fn)
    },
  },
}))
const { Linking } = await import('../src/index')

test('subscribes natively once, fans out, unsubscribes when empty', () => {
  const a: string[] = []
  const b: string[] = []
  const removeA = Linking.addURLListener((u) => a.push(u))
  expect(calls.length).toBe(1)
  const native = calls[0]!
  expect(typeof native).toBe('function')
  native('myapp://launch')
  expect(Linking.lastURL).toBe('myapp://launch')
  const removeB = Linking.addURLListener((u) => b.push(u))
  expect(calls.length).toBe(1)
  native('myapp://events/1')
  expect(a).toEqual(['myapp://launch', 'myapp://events/1'])
  expect(b).toEqual(['myapp://events/1'])
  removeA()
  expect(calls.length).toBe(1)
  native('myapp://events/2')
  expect(a.length).toBe(2)
  expect(b).toEqual(['myapp://events/1', 'myapp://events/2'])
  removeB()
  expect(calls.length).toBe(2)
  expect(calls[1]).toBeUndefined()
  const removeC = Linking.addURLListener(() => {})
  expect(calls.length).toBe(3)
  expect(typeof calls[2]).toBe('function')
  removeC()
  expect(calls.length).toBe(4)
  expect(Linking.lastURL).toBe('myapp://events/2')
})

test('calling a remover twice keeps other listeners subscribed', () => {
  const start = calls.length
  const removeA = Linking.addURLListener(() => {})
  const got: string[] = []
  const removeB = Linking.addURLListener((u) => got.push(u))
  removeA()
  removeA()
  expect(calls.length).toBe(start + 1)
  calls[start]!('myapp://x')
  expect(got).toEqual(['myapp://x'])
  removeB()
  expect(calls[calls.length - 1]).toBeUndefined()
})
