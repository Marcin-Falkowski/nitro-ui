import { expect, mock, test } from 'bun:test'

let stored: unknown = undefined
mock.module('nitro-ui-widgets', () => ({
  Widgets: {
    getData: () => stored,
    setData: (_kind: string, value: unknown) => { stored = value },
  },
}))

const { focuses, storedFocus, nextFocus } = await import('../widgets/focus')

test('cycles through all focuses once one is stored', () => {
  stored = { focus: 'Ship widgets' }
  expect([nextFocus(), nextFocus(), nextFocus()]).toEqual(['Write docs', 'Review PRs', 'Ship widgets'])
})

test('first tap in the app with nothing stored changes the shown focus', () => {
  stored = undefined
  // App.tsx: useState(() => storedFocus() ?? defaultFocus), defaultFocus = focuses[0]
  const shown = storedFocus() ?? focuses[0]
  // App.tsx tap: setFocus(nextFocus())
  const afterTap = nextFocus()
  console.log(`shown before tap: ${shown}; after first tap: ${afterTap}`)
  expect(afterTap).not.toBe(shown)
})
