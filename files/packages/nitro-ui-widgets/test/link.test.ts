import { expect, mock, test } from 'bun:test'

mock.module('nitro-ui-core', () => ({ Platform: { OS: 'ios', select: (o: Record<string, unknown>) => o.ios } }))
mock.module('../../nitro-ui-swiftui/src/specs/SwiftUITree.nitro', () => ({ SwiftUITree: class {} }))
const { configureURLScheme } = await import('../src/urls')
const { Column, Link, Text } = await import('../src/components')
const { flattenTree } = await import('nitro-ui-swiftui')

test('a widget Link without a scheme throws for paths', () => {
  configureURLScheme(undefined)
  expect(() => Link({ url: '/events/42', children: Text({ children: 'Hi' }) })).toThrow('A Link has the URL')
})

test('a widget Link resolves the path and flattens to a link node', () => {
  configureURLScheme('myapp')
  const { nodes } = flattenTree(Column({ children: Link({ url: '/events/42', children: Text({ children: 'A' }) }) }))
  const link = nodes.find((node) => 'control' in node)
  if (link === undefined || !('control' in link)) throw new Error('no link node')
  expect(link.url).toBe('myapp://events/42')
})
