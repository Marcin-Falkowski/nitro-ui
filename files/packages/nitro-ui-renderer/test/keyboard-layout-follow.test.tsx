import { afterEach, expect, mock, test } from 'bun:test'
import React from 'react'
import type { HybridObject } from 'nitro-core'
import type { View as NativeView, CornerCurve } from '../src/specs/View.nitro'
import type { Corner } from '../src/specs/Corner'
import type { Frame } from '../src/specs/Frame'
import type { GestureRecognizer } from '../src/specs/Gestures/GestureRecognizer.nitro'
import type { ListenerSubscription } from '../src/specs/ListenerSubscription'
import type { ViewController } from '../src/specs/ViewController.nitro'

interface LayoutNode {
  view: FakeView
  children: number[]
  owner?: number
}
let nextNode = 1
const nodes = new Map<number, LayoutNode>()
const created: FakeView[] = []
const heightListeners = new Set<(height: number, targetHeight: number) => void>()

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
  safeAreaInsets = { top: 0, right: 0, bottom: 20, left: 0 }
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

class FakeText extends FakeView {
  constructor() { super('text') }
}

class FakeController {
  view = new FakeView('root')
  keyboardHeight = 0
  addOnKeyboardHeightChangedListener(listener: (height: number, targetHeight: number) => void): ListenerSubscription {
    heightListeners.add(listener)
    return { remove: () => { heightListeners.delete(listener) } } as ListenerSubscription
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
  const view = node.view
  const parent = view.parent
  const current = view.getFrame()
  if (parent === undefined) {
    view.setFrame(current)
  } else if (parent.kind === 'root') {
    view.setFrame({ x: 0, y: 0, width: parent.frame.width, height: parent.frame.height })
  } else if (parent.kind === 'view') {
    let frame = { x: 0, y: 0, width: parent.frame.width, height: parent.frame.height }
    if (view.kind === 'absoluteFollower') {
      const bottom = (view as any).bottom ?? 0
      const height = (view as any).layoutHeight ?? current.height
      frame = { x: 0, y: parent.frame.height - bottom - height, width: parent.frame.width, height }
    }
    view.setFrame(frame)
  }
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
mock.module('../src/specs/View.nitro', () => ({ View: FakeView, Text: FakeText }))
mock.module('../src/specs/Text.nitro', () => ({ Text: FakeText }))
mock.module('#nitro/HybridObject', () => ({ HybridObject: class {} }))
mock.module('#nitro/NitroModules', () => ({ NitroModules: {} }))
mock.module('#nitro/Dispatcher', () => ({ Dispatcher: class {} }))
mock.module('#nitro/ArrayBuffer', () => ({}))
mock.module('#nitro/Promise', () => ({ NitroPromise: Promise }))
mock.module('#nitro/errors', () => ({ NitroError: Error }))

afterEach(() => {
  heightListeners.clear()
  nodes.clear()
  created.length = 0
  nextNode = 1
  mock.restore()
})

test('useKeyboardLayout updates frame during movement and re-renders only when settled', async () => {
  const { createNitroRenderer } = await import('../src/NitroRendererHostConfig')
  const { renderRoot } = await import('../src/renderRoot')
  const { View } = await import('../src/components/View')
  const { RootContext } = await import('../src/contexts/RootContext')
  const { RendererContext } = await import('../src/contexts/RendererContext')
  const { useKeyboardLayout } = await import('../src/hooks/useKeyboardLayout')

  const controller = new FakeController()
  controller.view.frame = { x: 0, y: 0, width: 320, height: 640 }
  const renderer = createNitroRenderer(controller.view)
  let renders = 0

  function Follower() {
    renders += 1
    const props = useKeyboardLayout((keyboard) => ({ position: 'absolute', left: 0, right: 0, bottom: keyboard.height, height: 40 }))
    return React.createElement(View, {
      ...props,
      ref: (node: any) => {
        ;(props.ref as any).current = node
        if (node) {
          ;(node as any).kind = 'absoluteFollower'
          ;(node as any).layoutHeight = 40
          ;(node as any).bottom = props.layout.bottom
        }
      },
    })
  }

  const tree = React.createElement(RootContext.Provider, { value: controller as unknown as ViewController },
    React.createElement(RendererContext.Provider, { value: renderer },
      React.createElement(View, { layout: { flex: 1 } }, React.createElement(Follower)),
    ),
  )

  renderRoot(tree, controller.view)
  const follower = created.findLast(v => v.kind === 'absoluteFollower')!
  expect(renders).toBe(1)
  expect(controller.view.frame.height - (follower.frame.y + follower.frame.height)).toBe(0)

  for (const listener of [...heightListeners]) listener(120, 300)
  expect(renders).toBe(1)
  expect(controller.view.frame.height - (follower.frame.y + follower.frame.height)).toBe(120)

  for (const listener of [...heightListeners]) listener(300, 300)
  expect(renders).toBe(2)
  expect(controller.view.frame.height - (follower.frame.y + follower.frame.height)).toBe(300)
})

test('KeyboardAvoidingView keeps content on safe area until keyboard reaches it', async () => {
  const { createNitroRenderer } = await import('../src/NitroRendererHostConfig')
  const { renderRoot } = await import('../src/renderRoot')
  const { View } = await import('../src/components/View')
  const { KeyboardAvoidingView } = await import('../src/components/KeyboardAvoidingView')
  const { Text } = await import('../src/components/Text')
  const { RootContext } = await import('../src/contexts/RootContext')
  const { RendererContext } = await import('../src/contexts/RendererContext')

  const controller = new FakeController()
  controller.view.frame = { x: 0, y: 0, width: 320, height: 640 }
  const renderer = createNitroRenderer(controller.view)

  function Screen() {
    return React.createElement(KeyboardAvoidingView, null,
      React.createElement(View, {
        ref: (node: any) => {
          if (node) node.kind = 'content'
        },
      }, React.createElement(Text, null, 'child')),
    )
  }

  const tree = React.createElement(RootContext.Provider, { value: controller as unknown as ViewController },
    React.createElement(RendererContext.Provider, { value: renderer }, React.createElement(Screen)),
  )
  renderRoot(tree, controller.view)

  const content = created.findLast(v => v.kind === 'content')!
  const initialBottom = controller.view.frame.height - (content.frame.y + content.frame.height)
  expect(initialBottom).toBe(20)

  for (const listener of [...heightListeners]) listener(10, 200)
  const belowKeyboardBottom = controller.view.frame.height - (content.frame.y + content.frame.height)
  expect(belowKeyboardBottom).toBe(20)

  for (const listener of [...heightListeners]) listener(80, 200)
  const coveredBottom = controller.view.frame.height - (content.frame.y + content.frame.height)
  expect(coveredBottom).toBe(80)
})
