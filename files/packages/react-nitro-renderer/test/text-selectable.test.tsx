import { beforeEach, expect, test } from 'bun:test'
import React from 'react'
import { createRoot } from 'react-dom/client'
import { Text, RichText } from '../src/components/Text'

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
  gestureRecognizers: unknown
  setOnLinkPress(_handler: ((spanIndex: number) => void) | undefined) {}
}

const created: FakeLabel[] = []

beforeEach(() => {
  created.length = 0
  ;(globalThis as any).nativeFabricUIManager = {
    createNode(_tag: number, type: string, _rootTag: number, props: any) {
      if (type !== 'Text') throw new Error(`Unexpected native type ${type}`)
      const label = new FakeLabel()
      created.push(label)
      Object.assign(label, props)
      return label
    },
    cloneNodeWithNewProps(node: FakeLabel, props: any) {
      Object.assign(node, props)
      return node
    },
    appendChild() {},
    createChildSet() { return {} },
    appendChildToSet() {},
    completeRoot() {},
  }
})

test('Text defaults selectable to false and applies true when requested', async () => {
  const container = document.createElement('div')
  const root = createRoot(container)
  root.render(<Text>Hello</Text>)
  await Promise.resolve()
  expect(created).toHaveLength(1)
  expect(created[0]?.text).toBe('Hello')
  expect(created[0]?.selectable).toBe(false)

  root.render(<Text selectable>Hello</Text>)
  await Promise.resolve()
  expect(created[0]?.selectable).toBe(true)
  expect(created[0]?.text).toBe('Hello')
})

test('RichText forwards selectable and spans together', async () => {
  const container = document.createElement('div')
  const root = createRoot(container)
  root.render(
    <RichText
      selectable
      spans={[
        { text: 'Docs ', color: '#112233' },
        { text: 'link', href: 'https://example.com', underline: true },
      ]}
    />,
  )
  await Promise.resolve()
  expect(created).toHaveLength(1)
  expect(created[0]?.selectable).toBe(true)
  expect(created[0]?.spans).toEqual([
    { text: 'Docs ', color: 0x112233ff },
    { text: 'link', href: 'https://example.com', underline: true, color: undefined },
  ])
})
