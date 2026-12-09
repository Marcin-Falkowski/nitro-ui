import { expect, test } from 'bun:test'
import { native } from './nativeDouble'

test('A: first listener gets launch URL, second gets lastURL, later URLs reach all', async () => {
  const { Linking } = await import('../src/index')
  native.launch('app://A')
  const first: string[] = []
  const second: string[] = []
  const r1 = Linking.addURLListener((u) => first.push(u))
  const r2 = Linking.addURLListener((u) => second.push(u))
  native.open('app://B')
  console.log('A first=', JSON.stringify(first), 'second=', JSON.stringify(second), 'lastURL=', Linking.lastURL)
  expect(first).toEqual(['app://A', 'app://B'])
  expect(second).toEqual(['app://A', 'app://B'])
  expect(Linking.lastURL).toBe('app://B')
  r1(); r2()
  expect(native.calls).toEqual(['set', 'clear'])
})
