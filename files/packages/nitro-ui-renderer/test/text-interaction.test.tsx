import { afterAll, beforeEach, expect, mock, test } from 'bun:test'
import React from 'react'
import type { HybridObject } from 'nitro-core'
import type { View as NativeView, CornerCurve } from '../src/specs/View.nitro'
import type { Corner } from '../src/specs/Corner'
import type { Frame } from '../src/specs/Frame'
import type { GestureRecognizer } from '../src/specs/Gestures/GestureRecognizer.nitro'

interface LayoutNode {
  view: FakeView
  children: number[]
  owner?: number
}
let nextNode = 1
const nodes = new Map<number, LayoutNode>()
const created: FakeView[] = []

function nodeFor(pointer: number): LayoutNode {
  const node = nodes.get(pointer)
  if (node === undefined) throw new Error(`Unknown test layout node: ${pointer}`)
  return node
}

function fakeView(view: NativeView | undefined): FakeView {
  if (view instanceof FakeView) return view
  throw new Error('Expected a test native view')
}

class FakeView implements NativeView {
  clipsToBounds = false
  readonly layoutNodePtr = nextNode++
  frame: Frame = { x: 0, y: 0, width: 320, height: 60 }
  parent?: FakeView
  children: FakeView[] = []
  text?: string
  backgroundColor?: number
  borderWidth?: number
  borderColor?: number
  opacity = 1
  cornerRadius = 0
  cornerCurve: CornerCurve = 'circular'
  maskedCorners: Corner[] = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight']
  safeAreaInsets = { top: 0, right: 0, bottom: 0, left: 0 }
  translation = { x: 0, y: 0, z: 0 }
  scale = { x: 1, y: 1, z: 1 }
  rotation = 0
  isUserInteractionEnabled = true
  gestureRecognizers?: GestureRecognizer[]
  color?: number
  fontSize = 17
  fontWeight: any = 'regular'
  font?: any
  textAlign?: any
  lineHeight?: number
  numberOfLines = 0
  ellipsizeMode: any = 'tail'

  constructor(readonly kind: string) {
    nodes.set(this.layoutNodePtr, { view: this, children: [] })
    created.push(this)
  }
  appendChild(value: NativeView) {
    const child = fakeView(value)
    child.parent?.removeChild(child)
    child.parent = this
    this.children.push(child)
  }
  insertBefore(value: NativeView, beforeValue: NativeView) {
    const child = fakeView(value)
    const before = fakeView(beforeValue)
    child.parent?.removeChild(child)
    const index = this.children.indexOf(before)
    child.parent = this
    this.children.splice(index, 0, child)
  }
  removeChild(value: NativeView) {
    const child = fakeView(value)
    this.children = this.children.filter(candidate => candidate !== child)
    child.parent = undefined
  }
  getFrame() { return this.frame }
  getFrameInWindow() { return this.frame }
  setFrame(value: Frame) { this.frame = value }
  setHidden(_hidden: boolean) {}
  setBackgroundColor(value?: number) { this.backgroundColor = value }
  setBorderColor(value?: number) { this.borderColor = value }
  setTranslation(x: number, y: number, z: number) { this.translation = { x, y, z } }
  setScale(x: number, y: number, z: number) { this.scale = { x, y, z } }
  setRotation(degrees: number) { this.rotation = degrees }
  setGestureRecognizers(recognizers?: GestureRecognizer[]) { this.gestureRecognizers = recognizers }
  afterUpdate() {}
  animate(): never { throw new Error('Animations are outside this renderer test') }
  animateSpring(): never { throw new Error('Animations are outside this renderer test') }
  equals(other: HybridObject) { return other === this }
  dispose() {}
}

class FakeLabel extends FakeView {
  isUserInteractionEnabled = false
  constructor() { super('text') }
}
class FakeContainer extends FakeView {
  constructor() { super('container') }
}

function detachNode(pointer: number) {
  const child = nodeFor(pointer)
  if (child.owner === undefined) return
  const parent = nodeFor(child.owner)
  parent.children = parent.children.filter(value => value !== pointer)
  child.owner = undefined
}
function applyTestFrames(pointer: number) {
  const node = nodeFor(pointer)
  node.view.setFrame({ x: 0, y: 0, width: 320, height: 60 })
  for (const child of node.children) applyTestFrames(child)
}

const layoutImpl = {
  NLNullNode() { return 0 },
  NLNodeFromHandle(pointer: number) { return pointer },
  NLChildCount(pointer: number) { return nodeFor(pointer).children.length },
  NLFirstChild(pointer: number) { return nodeFor(pointer).children[0] ?? 0 },
  NLAppendChild(parent: number, child: number) {
    detachNode(child)
    nodeFor(child).owner = parent
    nodeFor(parent).children.push(child)
  },
  NLInsertBefore(parent: number, child: number, before: number) {
    if (child === before) return
    detachNode(child)
    const children = nodeFor(parent).children
    const index = children.indexOf(before)
    nodeFor(child).owner = parent
    children.splice(index, 0, child)
  },
  NLRemoveChild(parent: number, child: number) {
    const children = nodeFor(parent).children
    const index = children.indexOf(child)
    if (index >= 0) children.splice(index, 1)
    nodeFor(child).owner = undefined
  },
  NLParentNode(pointer: number) { return nodeFor(pointer).owner ?? 0 },
  NLNextSibling(pointer: number) {
    const owner = nodeFor(pointer).owner
    if (owner === undefined) return 0
    const siblings = nodeFor(owner).children
    const index = siblings.indexOf(pointer)
    return siblings[index + 1] ?? 0
  },
  NLPreviousSibling(pointer: number) {
    const owner = nodeFor(pointer).owner
    if (owner === undefined) return 0
    const siblings = nodeFor(owner).children
    const index = siblings.indexOf(pointer)
    return siblings[index - 1] ?? 0
  },
  NLIsAttached(pointer: number) { return nodeFor(pointer).owner !== undefined },
  NLLayoutRoot(pointer: number, _minW: number, _maxW: number, _minH: number, _maxH: number) {
    applyTestFrames(pointer)
  },
  NLSetMeasureFunc() {},
  NLSetDirtiedFunc() {},
  NLMarkDirty() {},
  NLGetContext(pointer: number) { return pointer },
  NLSetContext() {},
  NLCopyConstraints() { return { minWidth: 0, maxWidth: 0, minHeight: 0, maxHeight: 0 } },
  NLDropConstraints() {},
  NLCopyChildren(pointer: number) { return [...nodeFor(pointer).children] },
  NLDropChildren() {},
  NLCreateNode() {
    const view = new FakeContainer()
    return view.layoutNodePtr
  },
  NLFreeNode() {},
}

const styleImpl = {
  NLStyleSetDisplay() {},
  NLStyleSetPosition() {},
  NLStyleSetDirection() {},
  NLStyleSetPointerEvents() {},
  NLStyleSetFlexDirection() {},
  NLStyleSetJustifyContent() {},
  NLStyleSetAlignItems() {},
  NLStyleSetAlignSelf() {},
  NLStyleSetAlignContent() {},
  NLStyleSetFlexWrap() {},
  NLStyleSetOverflow() {},
  NLStyleSetAspectRatio() {},
  NLStyleSetFlex() {},
  NLStyleSetFlexGrow() {},
  NLStyleSetFlexShrink() {},
  NLStyleSetFlexBasis() {},
  NLStyleSetPositionType() {},
  NLStyleSetPositionValue() {},
  NLStyleSetMargin() {},
  NLStyleSetPadding() {},
  NLStyleSetBorder() {},
  NLStyleSetGap() {},
  NLStyleSetDimension() {},
  NLStyleSetMinDimension() {},
  NLStyleSetMaxDimension() {},
}

mock.module('nitro-ui-layout', () => ({ ...layoutImpl, ...styleImpl }))
mock.module('../src/hybrids', () => ({
  ContainerView: FakeContainer,
  ScrollView: FakeContainer,
  ScrollViewContent: FakeContainer,
  Label: FakeLabel,
  ImageView: FakeContainer,
  TextInput: FakeContainer,
  ListView: FakeContainer,
  AssetFonts: { register() {} },
  HybridImageFactory: {},
  HybridImageLoader: {},
  HybridScreen: {},
  HybridWindow: {},
  HybridWindowScene: {},
  HybridAppearance: {},
  HybridApplication: {},
  HybridKeyboard: {},
}))

const { render } = await import('../src/render')
const { View } = await import('../src/components/View')
const { Text } = await import('../src/components/Text')

afterAll(() => {
  created.length = 0
  nodes.clear()
})

beforeEach(() => {
  created.length = 0
  nodes.clear()
  nextNode = 1
})

function mount(element: React.ReactElement) {
  const root = new FakeContainer()
  const renderer = render(element, root)
  const label = created.findLast(view => view instanceof FakeLabel) as FakeLabel | undefined
  if (label === undefined) throw new Error('Expected a FakeLabel to be created')
  return { root, renderer, label }
}

function gestures(id: string): GestureRecognizer[] {
  return [{ id } as unknown as GestureRecognizer]
}

test('keeps Text disabled when mounted with explicit false before gestures', () => {
  const { label } = mount(
    <View>
      <Text isUserInteractionEnabled={false} gestureRecognizers={gestures('a')}>Retry</Text>
    </View>,
  )
  expect(label.isUserInteractionEnabled).toBe(false)
})

test('keeps Text disabled when gestureRecognizers are replaced while explicit false remains', () => {
  const root = new FakeContainer()
  const renderer = render(
    <View>
      <Text isUserInteractionEnabled={false} gestureRecognizers={gestures('a')}>Retry</Text>
    </View>,
    root,
  )
  let label = created.findLast(view => view instanceof FakeLabel) as FakeLabel | undefined
  if (label === undefined) throw new Error('Expected a FakeLabel to be created')
  expect(label.isUserInteractionEnabled).toBe(false)

  renderer.render(
    <View>
      <Text isUserInteractionEnabled={false} gestureRecognizers={gestures('b')}>Retry</Text>
    </View>,
  )
  label = created.findLast(view => view instanceof FakeLabel) as FakeLabel | undefined
  if (label === undefined) throw new Error('Expected a FakeLabel to be created')
  expect(label.isUserInteractionEnabled).toBe(false)
})

test('keeps Text enabled when explicit true remains and gestures are removed', () => {
  const root = new FakeContainer()
  const renderer = render(
    <View>
      <Text isUserInteractionEnabled={true} gestureRecognizers={gestures('a')}>Retry</Text>
    </View>,
    root,
  )
  let label = created.findLast(view => view instanceof FakeLabel) as FakeLabel | undefined
  if (label === undefined) throw new Error('Expected a FakeLabel to be created')
  expect(label.isUserInteractionEnabled).toBe(true)

  renderer.render(
    <View>
      <Text isUserInteractionEnabled={true}>Retry</Text>
    </View>,
  )
  label = created.findLast(view => view instanceof FakeLabel) as FakeLabel | undefined
  if (label === undefined) throw new Error('Expected a FakeLabel to be created')
  expect(label.isUserInteractionEnabled).toBe(true)
})

test('falls back to gesture presence after removing explicit false', () => {
  const root = new FakeContainer()
  const renderer = render(
    <View>
      <Text isUserInteractionEnabled={false} gestureRecognizers={gestures('a')}>Retry</Text>
    </View>,
    root,
  )
  let label = created.findLast(view => view instanceof FakeLabel) as FakeLabel | undefined
  if (label === undefined) throw new Error('Expected a FakeLabel to be created')
  expect(label.isUserInteractionEnabled).toBe(false)

  renderer.render(
    <View>
      <Text gestureRecognizers={gestures('a')}>Retry</Text>
    </View>,
  )
  label = created.findLast(view => view instanceof FakeLabel) as FakeLabel | undefined
  if (label === undefined) throw new Error('Expected a FakeLabel to be created')
  expect(label.isUserInteractionEnabled).toBe(true)
})
