import { expect, test } from 'bun:test'
import { absoluteURL, configureURLScheme } from '../src/urls'

test('paths need a scheme', () => {
  configureURLScheme(undefined)
  expect(() => absoluteURL('/events/42', 'A Link')).toThrow('A Link has the URL "/events/42", which has no scheme')
  expect(absoluteURL('https://example.com/a', 'A Link')).toBe('https://example.com/a')
})

test('paths become scheme URLs', () => {
  configureURLScheme('myapp')
  expect(absoluteURL('/events/42', 'x')).toBe('myapp://events/42')
  expect(absoluteURL('events/42', 'x')).toBe('myapp://events/42')
  expect(absoluteURL('/events/' + encodeURIComponent('Lunch: Team'), 'x')).toBe('myapp://events/Lunch%3A%20Team')
  expect(absoluteURL('otherapp://x', 'x')).toBe('otherapp://x')
  expect(absoluteURL('/events?id=1#top', 'x')).toBe('myapp://events?id=1#top')
  console.log('root path / ->', JSON.stringify(absoluteURL('/', 'x')))
  console.log('relative "item:42" ->', JSON.stringify(absoluteURL('item:42', 'x')))
  configureURLScheme(undefined)
})
