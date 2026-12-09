import { expect, test } from 'bun:test'
import { native } from './nativeDouble'

test('B: after launch A and runtime B, a remounted listener should not get stale A and lastURL should stay B', async () => {
  const { Linking } = await import('../src/index')
  native.launch('app://A')
  const first: string[] = []
  const remove = Linking.addURLListener((u) => first.push(u))
  native.open('app://B')
  expect(Linking.lastURL).toBe('app://B')
  remove()
  const remounted: string[] = []
  Linking.addURLListener((u) => remounted.push(u))
  console.log('B first=', JSON.stringify(first), 'remounted=', JSON.stringify(remounted), 'lastURL=', Linking.lastURL)
  expect(remounted).not.toContain('app://A')
  expect(Linking.lastURL).toBe('app://B')
})
