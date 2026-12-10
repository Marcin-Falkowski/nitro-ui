import { beforeEach, expect, mock, test } from 'bun:test'

const store = new Map<string, string>()
mock.module('nitro-ui-widgets', () => ({
  Widgets: {
    getData(kind: string): unknown {
      const json = store.get(kind)
      if (json === undefined) return undefined
      return JSON.parse(json)
    },
    setData(kind: string, data: unknown): void {
      store.set(kind, JSON.stringify(data))
    },
  },
}))

const { focuses, nextFocus, storedFocus } = await import('../widgets/focus')

beforeEach(() => store.clear())

test('the widget action cycles through focuses from the stored one', () => {
  store.set('agenda', JSON.stringify({ focus: 'Ship widgets' }))
  const seen = [nextFocus(), nextFocus(), nextFocus()]
  console.log(`cycle from stored: ${JSON.stringify(seen)}`)
  expect(seen).toEqual(['Write docs', 'Review PRs', 'Ship widgets'])
  expect(storedFocus()).toBe('Ship widgets')
})

test('first app tap on a fresh install changes the focus App.tsx shows', () => {
  // App.tsx: useState(() => storedFocus() ?? defaultFocus), defaultFocus = focuses[0]
  const shown = storedFocus() ?? focuses[0]
  // App.tsx tap handler: setFocus(nextFocus())
  const afterTap = nextFocus()
  console.log(`fresh install: shown=${JSON.stringify(shown)} afterFirstTap=${JSON.stringify(afterTap)}`)
  expect(afterTap).not.toBe(shown)
})
