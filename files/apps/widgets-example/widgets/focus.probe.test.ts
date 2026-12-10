import { expect, mock, test } from 'bun:test'

const store = new Map<string, unknown>()
mock.module('nitro-ui-widgets', () => ({
  Widgets: {
    getData: (key: string) => (store.has(key) ? store.get(key) : null),
    setData: (key: string, value: unknown) => {
      store.set(key, value)
    },
  },
}))

const { focuses, nextFocus, storedFocus } = await import('./focus')

test('fresh install: first tap in the app changes the displayed focus', () => {
  store.clear()
  // App.tsx: const defaultFocus = focuses[0] ?? 'Ship widgets'; useState(() => storedFocus() ?? defaultFocus)
  const shown = storedFocus() ?? focuses[0] ?? 'Ship widgets'
  const afterTap = nextFocus()
  console.log(`FIRST_TAP shown=${JSON.stringify(shown)} afterTap=${JSON.stringify(afterTap)} stored=${JSON.stringify(store.get('agenda'))}`)
  expect(afterTap).not.toBe(shown)
})

test('stored focus cycles through all focuses', () => {
  store.clear()
  store.set('agenda', { focus: focuses[0] })
  const seen: string[] = []
  for (let i = 0; i < focuses.length; i++) seen.push(nextFocus())
  console.log(`CYCLE ${JSON.stringify(seen)}`)
  expect(seen).toEqual([focuses[1], focuses[2], focuses[0]])
})

test('unknown stored focus (older app version) moves to first', () => {
  store.clear()
  store.set('agenda', { focus: 'Something else' })
  const next = nextFocus()
  console.log(`UNKNOWN next=${JSON.stringify(next)}`)
  expect(next).toBe(focuses[0])
})
