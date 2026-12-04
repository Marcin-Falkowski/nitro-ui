import { beforeEach, expect, mock, test } from 'bun:test'
import type { HybridObject } from 'nitro-core'
import type { Frame } from '../src/specs/Frame'
import type { Corner } from '../src/specs/Corner'
import type { View as NativeView, CornerCurve } from '../src/specs/View.nitro'
import type { GestureRecognizer } from '../src/specs/Gestures/GestureRecognizer.nitro'
import type { Label as NativeLabel } from '../src/specs/Label.nitro'

interface YogaNode { children: number[]; owner?: number }
let nextNode = 1
const nodes = new Map<number, YogaNode>()

function nodeFor(pointer: number): YogaNode {
  const node = nodes.get(pointer)
  if (node == null) throw new Error(`Unknown test Yoga node: ${pointer}`)
  return node
}

class FakeView implements NativeView {
  readonly yogaNodePtr = nextNode++
  frame: Frame = { x: 0, y: 0, width: 320, height: 60 }
  parent?: FakeView
  children: FakeView[] = []
  opacity = 1
  cornerRadius = 0
  cornerCurve: CornerCurve = 'circular'
  maskedCorners: Corner[] = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight']
  safeAreaInsets = { top: 0, right: 0, bottom: 0, left: 0 }
  isUserInteractionEnabled = false

  constructor() {
    nodes.set(this.yogaNodePtr, { children: [] })
  }
  appendChild(value: NativeView) {
    const child = value as unknown as FakeView
    child.parent?.removeChild(child as unknown as NativeView)
    child.parent = this
    this.children.push(child)
  }
  insertBefore(value: NativeView, beforeValue: NativeView) {
    const child = value as unknown as FakeView
    const before = beforeValue as unknown as FakeView
    child.parent?.removeChild(child as unknown as NativeView)
    const index = this.children.indexOf(before)
    child.parent = this
    this.children.splice(index, 0, child)
  }
  removeChild(value: NativeView) {
    const child = value as unknown as FakeView
    this.children = this.children.filter(candidate => candidate !== child)
    child.parent = undefined
  }
  getFrame() { return this.frame }
  setFrame(value: Frame) { this.frame = value }
  setBackgroundColor(_value?: number) {}
  setBorderColor(_value?: number) {}
  setTranslation(_x: number, _y: number, _z: number) {}
  setScale(_x: number, _y: number, _z: number) {}
  setGestureRecognizers(_recognizers?: GestureRecognizer[]) {}
  afterUpdate() {}
  animate(): never { throw new Error('Animations are outside this renderer test') }
  animateSpring(): never { throw new Error('Animations are outside this renderer test') }
  equals(other: HybridObject) { return other === this }
  dispose() {}
}

class FakeLabel extends FakeView {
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
  linkPressHandler?: (spanIndex: number) => void
  setOnLinkPress(handler: ((spanIndex: number) => void) | undefined) {
    this.linkPressHandler = handler
  }
}

const created: FakeLabel[] = []

const yogaImpl = {
  YGNodeGetChildCount(pointer: number) { return nodeFor(pointer).children.length },
  YGNodeGetChild(pointer: number, index: number) { return nodeFor(pointer).children[index] },
  YGNodeGetOwner(pointer: number) { return nodeFor(pointer).owner },
  YGNodeInsertChild(pointer: number, childPointer: number, index: number) {
    const node = nodeFor(pointer)
    const child = nodeFor(childPointer)
    child.owner = pointer
    node.children.splice(index, 0, childPointer)
  },
  YGNodeRemoveChild(pointer: number, childPointer: number) {
    const node = nodeFor(pointer)
    const child = nodeFor(childPointer)
    node.children = node.children.filter(value => value !== childPointer)
    child.owner = undefined
  },
  YGNodeGetHasNewLayout() { return true },
  YGNodeSetHasNewLayout() {},
  YGNodeCalculateLayout() {},
  YGNodeLayoutGetWidth() { return 320 },
  YGNodeLayoutGetHeight() { return 60 },
  YGNodeLayoutGetLeft() { return 0 },
  YGNodeLayoutGetTop() { return 0 },
}
const yogaMock = new Proxy(yogaImpl, {
  get(target, property): unknown {
    if (property in target) return Reflect.get(target, property)
    if (typeof property === 'string' && property.startsWith('YGNodeStyleSet')) return () => {}
    return property
  },
})

beforeEach(() => {
  created.length = 0
  nextNode = 1
  nodes.clear()
  Object.defineProperty(globalThis, 'yoga', { value: yogaMock, configurable: true })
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
