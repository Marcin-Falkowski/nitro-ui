import { expect, mock, test } from 'bun:test'
import { join } from 'node:path'

mock.module(join(import.meta.dir, '../src/specs/SwiftUITree.nitro.ts'), () => ({ SwiftUITree: class {} }))
const { flattenTree } = await import('../src/tree')
const { HStack, Link, Spacer, Text, VStack } = await import('../src/components')

test('Link wraps its children by index, children before parent', () => {
  const element = VStack({
    children: [
      Link({ destination: 'myapp://events/1', padding: 4, children: HStack({ children: [Text({ children: 'x' }), Spacer({})] }) }),
      Text({ children: 'z' }),
    ],
  })
  const { nodes, root } = flattenTree(element)
  expect(root).toBe(nodes.length - 1)
  expect(nodes.length).toBe(6)
  const link = nodes[3] as any
  expect(link.control).toBe('link')
  expect(link.url).toBe('myapp://events/1')
  expect(link.children).toEqual([2])
  expect(link.modifiers.padding).toBe(4)
  expect((nodes[2] as any).children).toEqual([0, 1])
  expect((nodes[5] as any).children).toEqual([3, 4])
  nodes.forEach((node: any, index) => {
    if ('children' in node) for (const child of node.children) expect(child).toBeLessThan(index)
  })
  expect('children' in (nodes[0] as any)).toBe(false)
  expect('children' in (nodes[1] as any)).toBe(false)
})

test('Link with multiple and empty children', () => {
  const multi = flattenTree(Link({ destination: 'a://b', children: [Text({ children: 'a' }), null, false, [Text({ children: 'b' })]] }))
  expect((multi.nodes[multi.root] as any).children).toEqual([0, 1])
  const empty = flattenTree(Link({ destination: 'a://b' }))
  expect(empty.nodes.length).toBe(1)
  expect((empty.nodes[0] as any).children).toEqual([])
})

test('Link at fragment root', () => {
  const { nodes, root } = flattenTree([Link({ destination: 'a://1', children: Text({ children: 'a' }) }), Link({ destination: 'a://2', children: Text({ children: 'b' }) })])
  expect((nodes[root] as any).axis).toBe('vertical')
  expect((nodes[root] as any).children).toEqual([1, 3])
  expect((nodes[3] as any).children).toEqual([2])
})
