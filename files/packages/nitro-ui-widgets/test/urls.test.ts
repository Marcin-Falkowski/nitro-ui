import { expect, mock, test } from 'bun:test'

mock.module('nitro-core', () => ({
  NitroModules: { getHybridClass: (_name: string) => class {} },
  iOS: () => () => {},
  Android: () => () => {},
}))
mock.module('nitro-ui-core', () => ({ Platform: { OS: 'ios', select: (o: Record<string, unknown>) => o.ios } }))

const { absoluteURL, configureURLScheme } = await import('../src/urls')
const { Column, Link, Text } = await import('../src/components')
const { flattenTree } = await import('nitro-ui-swiftui')

test('paths without a configured scheme throw and name the source', () => {
  configureURLScheme(undefined)
  expect(() => absoluteURL('/events/42', 'The agenda timeline')).toThrow('The agenda timeline has the URL "/events/42", which has no scheme')
  expect(absoluteURL('myapp://events/42', 'x')).toBe('myapp://events/42')
  expect(() => Link({ url: '/events/42', children: Text({ children: 'Hi' }) })).toThrow('A Link has the URL')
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

test('a widget Link flattens to a control node with earlier child indices and an absolute url', () => {
  configureURLScheme('myapp')
  const element = Column({ children: [Link({ url: '/events/42', padding: 4, children: [Text({ children: 'A' }), Text({ children: 'B' })] })] })
  const { nodes, root } = flattenTree(element)
  console.log(JSON.stringify({ nodes, root }))
  expect(root).toBe(nodes.length - 1)
  const link = nodes.find((node) => 'control' in node)
  expect(link).toBeDefined()
  if (link === undefined || !('control' in link)) throw new Error('no link')
  expect(link.control).toBe('link')
  expect(link.url).toBe('myapp://events/42')
  expect(link.modifiers.padding).toBe(4)
  const linkIndex = nodes.indexOf(link)
  expect(link.children.length).toBe(2)
  for (const child of link.children) {
    expect(child).toBeLessThan(linkIndex)
    expect('text' in nodes[child]!).toBe(true)
  }
  const column = nodes[root]!
  if (!('axis' in column)) throw new Error('root is not a stack')
  expect(column.children).toEqual([linkIndex])
})
