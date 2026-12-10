import { expect, test } from 'bun:test'
import { absoluteURL, configureURLScheme } from '../src/urls'

test('paths without a configured scheme throw and name the source', () => {
  configureURLScheme(undefined)
  expect(() => absoluteURL('/events/42', 'The agenda timeline')).toThrow('The agenda timeline has the URL "/events/42", which has no scheme')
  expect(absoluteURL('myapp://events/42', 'x')).toBe('myapp://events/42')
})

test('paths resolve against the scheme; absolute URLs pass through', () => {
  configureURLScheme('myapp')
  expect(absoluteURL('/events/42', 'x')).toBe('myapp://events/42')
  expect(absoluteURL('events/42', 'x')).toBe('myapp://events/42')
  expect(absoluteURL('//events/42', 'x')).toBe('myapp://events/42')
  expect(absoluteURL('/events/Team%20Standup', 'x')).toBe('myapp://events/Team%20Standup')
  expect(absoluteURL('https://example.com/a', 'x')).toBe('https://example.com/a')
  expect(absoluteURL('other://a', 'x')).toBe('other://a')
})
