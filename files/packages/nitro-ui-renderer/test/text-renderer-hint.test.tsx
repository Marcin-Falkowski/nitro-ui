import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { createRoot } from 'react-dom/client'
import { StrictMode } from 'react'
import { Platform } from 'nitro-ui-core'
import { Text, View } from '../src'
import { createNitroRenderer } from '../src/NitroRendererHostConfig'
import type { View as NativeView, CornerCurve } from '../src/specs/View.nitro'
import type { Corner } from '../src/specs/Corner'
import type { Frame } from '../src/specs/Frame'
import type { GestureRecognizer } from '../src/specs/Gestures/GestureRecognizer.nitro'
import type { HybridObject } from 'nitro-core'

interface LayoutNode {
  view: FakeView
  children: number[]
  owner?: number
}
let nextNode = 1
const nodes = new Map<number, LayoutNode>()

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
  frame: Frame = { x: 0, y: 0, width: 320, height: 20 }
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

  constructor(readonly kind: string) {
    nodes.set(this.layoutNodePtr, { view: this, children: [] })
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
  setGestureRecognizers(_recognizers?: GestureRecognizer[]) {}
  afterUpdate() {}
  animate(): never { throw new Error('Animations are outside this renderer test') }
  animateSpring(): never { throw new Error('Animations are outside this renderer test') }
  equals(other: HybridObject) { return other === this }
  dispose() {}
}

class FakeLabel extends FakeView {
  iosRenderer: 'label' | 'core-text' = 'label'
  fontSize = 17
  lineHeight?: number
  numberOfLines = 0
  ellipsizeMode: 'tail' | 'clip' = 'tail'
  constructor() { super('text') }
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
  for (const child of node.children) {
    const childNode = nodeFor(child)
    if (childNode.view.kind === 'text') {
      childNode.view.setFrame({ x: 0, y: 0, width: 320, height: 20 })
    } else {
      childNode.view.setFrame({ x: 0, y: 0, width: 320, height: 60 })
    }
    applyTestFrames(child)
  }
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
    const owner = nodeFor(child).owner
    if (owner !== parent) return
    detachNode(child)
  },
  NLParentNode(pointer: number) { return nodeFor(pointer).owner ?? 0 },
  NLNextSibling(pointer: number) {
    const owner = nodeFor(pointer).owner
    if (owner === undefined) return 0
    const siblings = nodeFor(owner).children
    return siblings[siblings.indexOf(pointer) + 1] ?? 0
  },
  NLMarkDirty(_pointer: number) {},
  NLLayoutTree(root: number, _width: number, _height: number) { applyTestFrames(root) },
}

mock.module('nitro-ui-layout', () => layoutImpl)
mock.module('../src/specs/Label.nitro', () => ({ Label: FakeLabel }))
mock.module('../src/specs/View.nitro', () => ({ View: FakeView }))

describeLikeReact()
function describeLikeReact() {}

const warn = mock(() => {})
const originalOS = Platform.OS

beforeEach(() => {
  ;(console.warn as unknown) = warn
  warn.mockClear()
  ;(Platform as { OS: string }).OS = 'ios'
})

afterEach(() => {
  ;(Platform as { OS: string }).OS = originalOS
  nodes.clear()
  nextNode = 1
})

function renderApp(element: JSX.Element) {
  const rootView = new FakeView('root')
  const renderer = createNitroRenderer(rootView)
  const root = createRoot({} as never, { unstable_strictMode: false, identifierPrefix: '', onUncaughtError() {}, onCaughtError() {}, onRecoverableError() {} } as never)
  return { rootView, renderer, root }
}

test('warns once for default renderer with numberOfLines=1', () => {
  const rootView = new FakeView('root')
  const renderer = createNitroRenderer(rootView)
  const tree = renderer.createContainer(rootView, 0, null, false, null, '', console.error, null)
  renderer.updateContainer(
    <View><Text numberOfLines={1}>Price</Text><Text numberOfLines={1}>Count</Text></View>,
    tree,
    null,
    null,
  )
  expect(warn).toHaveBeenCalledTimes(1)
  expect(warn.mock.calls[0]?.[0]).toContain('numberOfLines={1}')
  expect(warn.mock.calls[0]?.[0]).toContain('iosRenderer="core-text"')
})

test('iosRenderer="label" silences the hint', () => {
  const rootView = new FakeView('root')
  const renderer = createNitroRenderer(rootView)
  const tree = renderer.createContainer(rootView, 0, null, false, null, '', console.error, null)
  renderer.updateContainer(
    <View><Text numberOfLines={1} iosRenderer="label">Price</Text></View>,
    tree,
    null,
    null,
  )
  expect(warn).not.toHaveBeenCalled()
})

test('warns for unlimited-lines text that fits on one line', () => {
  const rootView = new FakeView('root')
  const renderer = createNitroRenderer(rootView)
  const tree = renderer.createContainer(rootView, 0, null, false, null, '', console.error, null)
  renderer.updateContainer(
    <View><Text>Short title</Text></View>,
    tree,
    null,
    null,
  )
  expect(warn).toHaveBeenCalledTimes(1)
  expect(warn.mock.calls[0]?.[0]).toContain('fits on one line')
})
