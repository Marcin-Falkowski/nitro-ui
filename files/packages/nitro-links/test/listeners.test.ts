import { expect, mock, test } from 'bun:test'

const calls: Array<((url: string) => void) | undefined> = []
mock.module('../src/specs/Linking.nitro', () => ({
  Linking: {
    openURL: async () => {},
    setOnURL: (fn?: (url: string) => void) => { calls.push(fn) },
  },
}))
const { Linking } = await import('../src/index')

test('first listener registers native callback, all listeners receive URLs, last removal unregisters', () => {
  const a: string[] = []
  const b: string[] = []
  const removeA = Linking.addURLListener((u) => a.push(u))
  expect(calls.length).toBe(1)
  const native = calls[0]!
  expect(typeof native).toBe('function')
  native('myapp://launch')
  expect(a).toEqual(['myapp://launch'])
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
  const c: string[] = []
  const removeC = Linking.addURLListener((u) => c.push(u))
  expect(calls.length).toBe(3)
  expect(typeof calls[2]).toBe('function')
  removeC()
})
