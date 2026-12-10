import { expect, mock, test } from 'bun:test'

mock.module('../src/specs/SwiftUITree.nitro', () => ({ SwiftUITree: class {} }))
const { Link, Text, VStack } = await import('../src/components')
const { flattenTree } = await import('../src/tree')

test('a Link flattens to a control node with earlier child indices', () => {
  const element = VStack({ children: [Link({ destination: 'myapp://events/42', padding: 4, children: [Text({ children: 'A' }), Text({ children: 'B' })] })] })
  const { nodes, root } = flattenTree(element)
  console.log(JSON.stringify({ nodes, root }))
  expect(root).toBe(nodes.length - 1)
  const link = nodes.find((node) => 'control' in node)
  if (link === undefined || !('control' in link)) throw new Error('no link node')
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

test('nested Links inside a Link keep indices before parents', () => {
  const element = Link({ destination: 'a://x', children: VStack({ children: Link({ destination: 'a://y', children: Text({ children: 'C' }) }) }) })
  const { nodes, root } = flattenTree(element)
  nodes.forEach((node, index) => {
    if ('children' in node) for (const c of node.children) expect(c).toBeLessThan(index)
  })
  expect('control' in nodes[root]!).toBe(true)
})
