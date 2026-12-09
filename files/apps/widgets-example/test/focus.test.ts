import { expect, mock, test, beforeEach } from 'bun:test'

const store = new Map<string, unknown>()
const writes: unknown[] = []
mock.module('nitro-ui-widgets', () => ({
  Widgets: {
    getData: (kind: string) => store.get(kind),
    setData: (kind: string, value: unknown) => {
      writes.push(value)
      store.set(kind, value)
    },
  },
}))

const { focuses, nextFocus, storedFocus } = await import('../widgets/focus')

beforeEach(() => {
  store.clear()
  writes.length = 0
})

test('app: first tap on a fresh install changes the visible focus (base went Ship widgets -> Write docs)', () => {
  // Mirrors App.tsx: useState(() => storedFocus() ?? focuses[0]) then gesture.onTap = () => setFocus(nextFocus())
  const initial = storedFocus() ?? focuses[0]
  const afterFirstTap = nextFocus()
  console.log(`fresh install: initial=${JSON.stringify(initial)} afterFirstTap=${JSON.stringify(afterFirstTap)} stored=${JSON.stringify(writes)}`)
  expect(afterFirstTap).not.toBe(initial)
})

test('cycles through every focus once a value is stored', () => {
  store.set('agenda', { focus: 'Ship widgets' })
  const seen = [nextFocus(), nextFocus(), nextFocus()]
  console.log(`cycle from stored 'Ship widgets': ${JSON.stringify(seen)}`)
  expect(seen).toEqual(['Write docs', 'Review PRs', 'Ship widgets'])
})

test('an unknown stored focus (e.g. from another app version) restarts the cycle', () => {
  store.set('agenda', { focus: 'Old focus' })
  const next = nextFocus()
  console.log(`unknown stored -> ${JSON.stringify(next)}`)
  expect(focuses).toContain(next)
})
