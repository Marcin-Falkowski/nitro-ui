import { afterEach, expect, mock, test } from 'bun:test'
import React, { useEffect } from 'react'
import { renderRoot } from '../src/renderRoot'
import { RootContext } from '../src/contexts/RootContext'
import { RendererContext } from '../src/contexts/RendererContext'
import { useKeyboardLayout } from '../src/hooks/useKeyboardLayout'
import type { ListenerSubscription } from '../src/specs/ListenerSubscription'
import type { ViewController } from '../src/specs/ViewController.nitro'
import type { View as NativeView, CornerCurve } from '../src/specs/View.nitro'
import type { HybridObject } from 'nitro-core'
import type { Corner } from '../src/specs/Corner'
import type { Frame } from '../src/specs/Frame'
import type { GestureRecognizer } from '../src/specs/Gestures/GestureRecognizer.nitro'

interface LayoutNode { view: FakeView; children: number[]; owner?: number }
let nextNode = 1
const nodes = new Map<number, LayoutNode>()
const created: FakeView[] = []
const subscriptions: Array<{ remove: () => void }> = []
const heightListeners = new Set<(height: number, targetHeight: number) => void>()
const layoutListeners = new Set<() => void>()
let keyboardHeight = 0
let rootController: FakeController | undefined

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
  setGestureRecognizers(_recognizers?: GestureRecognizer[]) {}
  afterUpdate() {}
  animate(): never { throw new Error('Animations are outside this renderer test') }
  animateSpring(): never { throw new Error('Animations are outside this renderer test') }
  equals(other: HybridObject) { return other === this }
  dispose() {}
}

class FakeController {
  view = new FakeView('root')
  get keyboardHeight() { return keyboardHeight }
  addOnKeyboardHeightChangedListener(listener: (height: number, targetHeight: number) => void): ListenerSubscription {
    heightListeners.add(listener)
    const subscription = { remove: () => { heightListeners.delete(listener) } }
    subscriptions.push(subscription)
    return subscription as ListenerSubscription
  }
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
  const parent = node.view.parent
  const index = parent?.children.indexOf(node.view) ?? 0
  const current = node.view.getFrame()
  node.view.setFrame({ ...current, x: 0, y: index * 100, width: current.width || 320, height: current.height || 60 })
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
  NLApplyLayout(pointer: number) { applyTestFrames(pointer) },
}

mock.module('nitro-ui-layout', () => layoutImpl)
mock.module('../src/specs/View.nitro', () => ({
  View: FakeView,
  Text: class FakeText extends FakeView { constructor() { super('text') } },
}))
mock.module('../src/specs/Text.nitro', () => ({
  Text: class FakeText extends FakeView { constructor() { super('text') } },
}))

function TestFollower({ onRender }: { onRender: () => void }) {
  onRender()
  const follower = useKeyboardLayout((keyboard) => ({
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: keyboard.height,
    height: 40,
  }))
  return React.createElement((require('../src/components/View') as typeof import('../src/components/View')).View, { ...follower })
}

afterEach(() => {
  heightListeners.clear()
  layoutListeners.clear()
  subscriptions.length = 0
  nodes.clear()
  created.length = 0
  nextNode = 1
  keyboardHeight = 0
  rootController = undefined
  mock.restore()
})

test('useKeyboardLayout updates layout during keyboard movement and only re-renders when settled', async () => {
  const { createNitroRenderer } = await import('../src/NitroRendererHostConfig')
  const { View } = await import('../src/components/View')

  rootController = new FakeController()
  const renderer = createNitroRenderer(rootController.view)
  const renderCount = { value: 0 }
  const layoutPings: number[] = []
  const removeLayoutListener = renderer.addLayoutListener(() => {
    layoutPings.push(created.findLast(v => v.kind !== 'root')?.getFrame().y ?? -1)
  })

  const tree = React.createElement(RootContext.Provider, { value: rootController as unknown as ViewController },
    React.createElement(RendererContext.Provider, { value: renderer },
      React.createElement(View, { layout: { flex: 1 } },
        React.createElement(TestFollower, { onRender: () => { renderCount.value += 1 } }),
      ),
    ),
  )

  const root = renderer.reconciler.createContainer({ rootView: rootController.view } as any, 0, null, false, null, '', console.error, null)
  renderer.reconciler.updateContainer(tree, root, null, () => {})

  expect(renderCount.value).toBe(1)
  const followerView = created.at(-1)
  expect(followerView?.getFrame().height).toBe(40)

  for (const listener of [...heightListeners]) listener(120, 300)
  expect(renderCount.value).toBe(1)
  expect(layoutPings.length).toBeGreaterThan(0)
  expect(followerView?.getFrame().height).toBe(40)

  const duringMoveBottom = rootController.view.getFrame().height - (followerView!.getFrame().y + followerView!.getFrame().height)
  expect(duringMoveBottom).toBe(120)

  for (const listener of [...heightListeners]) listener(300, 300)
  expect(renderCount.value).toBe(2)

  const settledBottom = rootController.view.getFrame().height - (followerView!.getFrame().y + followerView!.getFrame().height)
  expect(settledBottom).toBe(300)

  removeLayoutListener()
})
