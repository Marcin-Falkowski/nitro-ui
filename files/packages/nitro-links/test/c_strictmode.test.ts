import { expect, test } from 'bun:test'
import { native } from './nativeDouble'

test('C: StrictMode-style add/remove/add of the same listener delivers the launch URL once', async () => {
  const { Linking } = await import('../src/index')
  native.launch('app://A')
  const got: string[] = []
  const listener = (u: string) => { got.push(u) }
  const remove = Linking.addURLListener(listener)
  remove()
  Linking.addURLListener(listener)
  console.log('C got=', JSON.stringify(got), 'native calls=', JSON.stringify(native.calls))
  expect(got).toEqual(['app://A'])
})
