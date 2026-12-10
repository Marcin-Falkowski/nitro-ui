import { expect, mock, test } from 'bun:test'

type Fn = (url: string) => void
const calls: Array<Fn | undefined> = []
const fake = {
  openURL: async (_url: string) => {},
  setOnURL: (fn?: Fn) => {
    calls.push(fn)
  },
}
mock.module('nitro-core', () => ({
  NitroModules: { getHybridClass: (name: string) => (name === 'links.Linking' ? fake : undefined) },
  iOS: () => () => {},
  Android: () => () => {},
}))
const { Linking } = await import('../src/index')

function native(): Fn {
  const fn = calls.at(-1)
  if (fn === undefined) throw new Error('native listener is not registered')
  return fn
}

test('registers native once, fans out to all listeners, unregisters after the last remove', () => {
  const start = calls.length
  const a: string[] = []
  const removeA = Linking.addURLListener((u) => a.push(u))
  expect(calls.length).toBe(start + 1)
  native()('nitrowidgets://events/Standup')
  expect(a).toEqual(['nitrowidgets://events/Standup'])
  expect(Linking.lastURL).toBe('nitrowidgets://events/Standup')
  const b: string[] = []
  const removeB = Linking.addURLListener((u) => b.push(u))
  expect(calls.length).toBe(start + 1)
  native()('nitrowidgets://events/Lunch')
  expect(a).toEqual(['nitrowidgets://events/Standup', 'nitrowidgets://events/Lunch'])
  expect(b).toEqual(['nitrowidgets://events/Lunch'])
  removeA()
  expect(calls.length).toBe(start + 1)
  removeB()
  expect(calls.length).toBe(start + 2)
  expect(calls.at(-1)).toBeUndefined()
})

test('StrictMode add/remove/add leaves a native listener registered that reaches the listener', () => {
  const start = calls.length
  const got: string[] = []
  const listener = (u: string) => got.push(u)
  const remove1 = Linking.addURLListener(listener)
  remove1()
  const remove2 = Linking.addURLListener(listener)
  expect(calls.length).toBe(start + 3)
  expect(calls[start + 1]).toBeUndefined()
  native()('nitrowidgets://events/Review')
  expect(got).toEqual(['nitrowidgets://events/Review'])
  remove2()
})
