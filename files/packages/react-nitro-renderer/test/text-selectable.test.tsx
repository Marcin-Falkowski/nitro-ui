import { beforeEach, expect, mock, test } from 'bun:test'
import type { Label as NativeLabel } from '../src/specs/Label.nitro'

class FakeLabel {
  selectable = false
  text?: string
  spans?: { text: string; href?: string; underline?: boolean; color?: number }[]
  color = 0
  fontSize = 0
  fontWeight = 'regular'
  font?: string
  lineHeight?: number
  numberOfLines = 0
  ellipsizeMode = 'tail'
  isUserInteractionEnabled = false
  setOnLinkPress(_handler: ((spanIndex: number) => void) | undefined) {}
}

const created: FakeLabel[] = []

beforeEach(() => {
  created.length = 0
})

mock.module('../src/hybrids', () => ({
  Label: class extends FakeLabel {
    constructor() {
      super()
      created.push(this)
    }
  },
}))

test('Text defaults selectable to false and applies true when requested', async () => {
  const { Text } = await import('../src/components/Text')
  const node = Text.render({ children: 'Hello' }, null) as NativeLabel as FakeLabel
  expect(created).toHaveLength(1)
  expect(node.text).toBe('Hello')
  expect(node.selectable).toBe(false)

  Text.render({ children: 'Hello', selectable: true }, node as unknown as NativeLabel)
  expect(node.text).toBe('Hello')
  expect(node.selectable).toBe(true)
})

test('RichText forwards selectable and mapped spans', async () => {
  const { RichText } = await import('../src/components/Text')
  const node = RichText({
    selectable: true,
    spans: [
      { text: 'Docs ', color: '#112233' },
      { text: 'link', href: 'https://example.com', underline: true },
    ],
  }) as NativeLabel as FakeLabel

  expect(created).toHaveLength(1)
  expect(node.selectable).toBe(true)
  expect(node.spans).toEqual([
    { text: 'Docs ', color: 0x112233ff, href: undefined, underline: undefined },
    { text: 'link', href: 'https://example.com', underline: true, color: undefined },
  ])
})

test('gesture recognizers still enable interaction independently of selectable default', async () => {
  const { Text } = await import('../src/components/Text')
  const gestureRecognizers = [{}] as never[]
  const node = Text.render({ children: 'Tap me', gestureRecognizers }, null) as NativeLabel as FakeLabel
  expect(node.selectable).toBe(false)
  expect(node.isUserInteractionEnabled).toBe(true)
})
