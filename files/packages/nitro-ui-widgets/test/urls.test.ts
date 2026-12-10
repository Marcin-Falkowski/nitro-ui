import { expect, test } from 'bun:test'
import { absoluteURL, configureURLScheme } from '../src/urls'

test('without a scheme, absolute URLs pass and paths throw', () => {
  configureURLScheme(undefined)
  expect(absoluteURL('myapp://events/42', 'A Link')).toBe('myapp://events/42')
  expect(absoluteURL('https://example.com/x', 'A Link')).toBe('https://example.com/x')
  expect(() => absoluteURL('/events/42', 'The Agenda timeline')).toThrow('The Agenda timeline has the URL "/events/42", which has no scheme')
})

test('with a scheme, paths become scheme URLs', () => {
  configureURLScheme('nitrowidgets')
  expect(absoluteURL('/events/42', 'x')).toBe('nitrowidgets://events/42')
  expect(absoluteURL('events/42', 'x')).toBe('nitrowidgets://events/42')
  expect(absoluteURL('///events/42', 'x')).toBe('nitrowidgets://events/42')
  expect(absoluteURL('https://a.b/c', 'x')).toBe('https://a.b/c')
  const url = absoluteURL(`/events/${encodeURIComponent('Lunch with Ana')}`, 'x')
  expect(url).toBe('nitrowidgets://events/Lunch%20with%20Ana')
  const parsed = new URL(url)
  expect(parsed.protocol).toBe('nitrowidgets:')
  expect(parsed.host).toBe('events')
  expect(parsed.pathname).toBe('/Lunch%20with%20Ana')
  configureURLScheme(undefined)
  expect(() => absoluteURL('/events/42', 'x')).toThrow()
})
