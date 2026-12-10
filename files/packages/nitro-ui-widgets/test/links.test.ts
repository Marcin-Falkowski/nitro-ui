import { expect, mock, test } from 'bun:test'

mock.module('nitro-ui-core', () => ({ Platform: { OS: 'ios', select: (o: any) => o.ios } }))
mock.module('../../nitro-ui-swiftui/src/specs/SwiftUITree.nitro', () => ({ SwiftUITree: class { constructor(public nodes: unknown, public root: unknown) {} } }))

const { absoluteURL, configureURLScheme } = await import('../src/urls')
const { Link, Text, Row } = await import('../src/components')
const { flattenTree } = await import('nitro-ui-swiftui')

function checkOrder(nodes: any[]) {
  nodes.forEach((node, index) => {
    if ('children' in node) for (const child of node.children) expect(child).toBeLessThan(index)
  })
}

test('paths become scheme URLs, absolute URLs pass through', () => {
  configureURLScheme('myapp')
  expect(absoluteURL('/events/42', 'X')).toBe('myapp://events/42')
  expect(absoluteURL('events/42', 'X')).toBe('myapp://events/42')
  expect(absoluteURL('//events/42', 'X')).toBe('myapp://events/42')
  expect(absoluteURL('/events/a%20b?x=1#y', 'X')).toBe('myapp://events/a%20b?x=1#y')
  expect(absoluteURL('https://example.com/a', 'X')).toBe('https://example.com/a')
  expect(absoluteURL('other+x.y-z://p', 'X')).toBe('other+x.y-z://p')
  console.log('OBSERVED empty path ->', JSON.stringify(absoluteURL('', 'X')), '; "/" ->', JSON.stringify(absoluteURL('/', 'X')))
})

test('a path without a scheme throws naming the place', () => {
  configureURLScheme(undefined)
  expect(() => absoluteURL('/events/42', 'The Agenda timeline')).toThrow('The Agenda timeline has the URL "/events/42", which has no scheme')
  expect(absoluteURL('myapp://events/42', 'X')).toBe('myapp://events/42')
})

test('widget Link flattens to a control node with ordered children', () => {
  configureURLScheme('nitrowidgets')
  const element = Row({ spacing: 4, children: [Link({ url: `/events/${encodeURIComponent('Stand up')}`, children: Row({ children: [Text({ children: 'a' }), Text({ children: 'b' })] }) }), Text({ children: 'c' })] })
  const { nodes, root } = flattenTree(element)
  console.log('NODES', JSON.stringify(nodes))
  checkOrder(nodes)
  const control: any = nodes.find((n: any) => 'control' in n)
  expect(control).toBeDefined()
  expect(control.control).toBe('link')
  expect(control.url).toBe('nitrowidgets://events/Stand%20up')
  expect(control.children.length).toBe(1)
  const inner: any = nodes[control.children[0]]
  expect(inner.axis).toBe('horizontal')
  expect(inner.children.length).toBe(2)
  expect(root).toBe(nodes.length - 1)
  configureURLScheme(undefined)
  expect(() => Link({ url: '/x', children: Text({ children: 'a' }) })).toThrow('A Link has the URL "/x"')
})
