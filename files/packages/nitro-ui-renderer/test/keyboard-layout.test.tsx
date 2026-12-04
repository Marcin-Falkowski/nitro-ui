import { afterAll, beforeEach, expect, mock, test } from 'bun:test'
import { useLayoutEffect, type ReactNode } from 'react'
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
  frame: Frame = { x: 0, y: 0, width: 0, height: 0 }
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
  __layout: Record<string, unknown> = {}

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
  getFrameInWindow() {
    let x = this.frame.x
    let y = this.frame.y
    let current = this.parent
    while (current !== undefined) {
      x += current.frame.x
      y += current.frame.y
      current = current.parent
    }
    return { x, y, width: this.frame.width, height: this.frame.height }
  }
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

function detachNode(pointer: number) {
  const child = nodeFor(pointer)
  if (child.owner === undefined) return
  const parent = nodeFor(child.owner)
  parent.children = parent.children.filter(value => value !== pointer)
  child.owner = undefined
}

function numberProp(view: FakeView, name: string): number | undefined {
  const value = view.__layout[name]
  return typeof value === 'number' ? value : undefined
}

function layoutChildren(pointer: number) {
  const node = nodeFor(pointer)
  const parent = node.view
  const parentWidth = parent.frame.width
  const parentHeight = parent.frame.height

  let flowY = 0
  for (const childPointer of node.children) {
    const child = nodeFor(childPointer).view
    const position = child.__layout.position
    const left = numberProp(child, 'left') ?? 0
    const right = numberProp(child, 'right') ?? 0
    const explicitTop = numberProp(child, 'top')
    const bottom = numberProp(child, 'bottom')
    const width = numberProp(child, 'width') ?? Math.max(0, parentWidth - left - right)
    const height = numberProp(child, 'height') ?? 0
    const top = position === 'absolute'
      ? (explicitTop ?? (bottom !== undefined ? parentHeight - bottom - height : 0))
      : flowY + (explicitTop ?? 0)
    child.setFrame({ x: left, y: top, width, height })
    if (position !== 'absolute') flowY = top + height
    layoutChildren(childPointer)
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
    if (index < 0) throw new Error('Missing reference child')
    nodeFor(child).owner = parent
    children.splice(index, 0, child)
  },
  NLRemoveChild(parent: number, child: number) {
    if (nodeFor(child).owner === parent) detachNode(child)
  },
  NLSolve() {},
  NLApplyLayout(pointer: number) { layoutChildren(pointer) },
}
const layoutMock = new Proxy(layoutImpl, {
  get(target, property): unknown {
    if (property in target) return Reflect.get(target, property)
    if (typeof property === 'string' && property.startsWith('NLSet')) {
      return (pointer: number, value: unknown) => {
        nodeFor(pointer).view.__layout[property.slice(5).toLowerCase()] = value
      }
    }
    return property
  },
})
const originalLayout = Object.getOwnPropertyDescriptor(globalThis, 'nitroLayout')
Object.defineProperty(globalThis, 'nitroLayout', { value: layoutMock, configurable: true })

afterAll(() => {
  if (originalLayout === undefined) Reflect.deleteProperty(globalThis, 'nitroLayout')
  else Object.defineProperty(globalThis, 'nitroLayout', originalLayout)
})

mock.module('../src/hybrids', () => ({
  Application: { createView: () => new FakeView('view') },
  Label: class extends FakeView { constructor() { super('text') } },
}))

const { createNitroRenderer } = await import('../src/NitroRendererHostConfig')
const { RendererContext } = await import('../src/contexts/RendererContext')
const { RootContext } = await import('../src/contexts/RootContext')
const { View } = await import('../src/components/View')
const { KeyboardAvoidingView } = await import('../src/components/KeyboardAvoidingView')
const { useKeyboardLayout } = await import('../src/hooks/useKeyboardLayout')

class FakeSubscription {
  constructor(readonly remove: () => void) {}
}

class FakeController {
  view: FakeView
  keyboardHeight = 0
  private keyboardListeners = new Set<(height: number, targetHeight: number) => void>()
  private safeAreaListeners = new Set<() => void>()
  constructor(view: FakeView) { this.view = view }
  addOnKeyboardHeightChangedListener(listener: (height: number, targetHeight: number) => void) {
    this.keyboardListeners.add(listener)
    return new FakeSubscription(() => { this.keyboardListeners.delete(listener) })
  }
  addOnKeyboardInsetChangedListener(_listener: (inset: number) => void) {
    return new FakeSubscription(() => {})
  }
  addOnSafeAreaInsetsChangedListener(listener: () => void) {
    this.safeAreaListeners.add(listener)
    return new FakeSubscription(() => { this.safeAreaListeners.delete(listener) })
  }
  emitKeyboard(height: number, targetHeight = height) {
    this.keyboardHeight = height
    for (const listener of [...this.keyboardListeners]) listener(height, targetHeight)
  }
}

function mount(controller: FakeController) {
  const renderer = createNitroRenderer(controller.view)
  const reconciler = renderer.reconciler
  const fail = (error: unknown) => { throw error }
  const fiber = reconciler.createContainer({ rootView: controller.view }, 1, null, false, false, 'test', fail, fail, fail, () => {}, null)
  return {
    render(content: ReactNode) {
      const element = (
        <RootContext value={controller as never}>
          <RendererContext value={renderer}>{content}</RendererContext>
        </RootContext>
      )
      reconciler.updateContainerSync(element, fiber, null, null)
      reconciler.flushSyncWork()
    },
  }
}

beforeEach(() => {
  created.length = 0
  nodes.clear()
  nextNode = 1
})

test('useKeyboardLayout applies one immediate layout change per keyboard callback', () => {
  const root = new FakeView('root')
  root.frame = { x: 0, y: 0, width: 320, height: 640 }
  const controller = new FakeController(root)
  const app = mount(controller)
  const seen: number[] = []

  function Probe() {
    const props = useKeyboardLayout((keyboard) => {
      seen.push(keyboard.height)
      return { position: 'absolute', left: 0, right: 0, bottom: keyboard.height, height: 40 }
    })
    return <View {...props} />
  }

  app.render(<Probe />)
  const moving = created.at(-1)
  if (moving === undefined) throw new Error('Expected moving view')
  expect(moving.frame.y).toBe(600)

  controller.emitKeyboard(120, 200)
  expect(moving.frame.y).toBe(480)
  expect(seen).toEqual([0, 120])

  controller.emitKeyboard(200, 200)
  expect(moving.frame.y).toBe(400)
  expect(seen).toEqual([0, 120, 200, 200])
})

test('KeyboardAvoidingView shrinks only after keyboard reaches the container bottom edge', () => {
  const root = new FakeView('root')
  root.frame = { x: 0, y: 0, width: 320, height: 640 }
  root.safeAreaInsets = { top: 0, right: 0, bottom: 20, left: 0 }
  const controller = new FakeController(root)
  const app = mount(controller)

  function Screen() {
    return (
      <View layout={{ position: 'absolute', left: 0, right: 0, top: 100, height: 200 }}>
        <KeyboardAvoidingView>
          <View layout={{ height: 50 }} />
        </KeyboardAvoidingView>
      </View>
    )
  }

  app.render(<Screen />)
  const content = created.at(-1)
  if (content === undefined) throw new Error('Expected content view')
  expect(content.frame.height).toBe(180)

  controller.emitKeyboard(60, 60)
  expect(content.frame.height).toBe(180)

  controller.emitKeyboard(180, 180)
  expect(content.frame.height).toBe(160)
})

test('KeyboardAvoidingView keyboard callback does not recurse through layout listener updates', () => {
  const root = new FakeView('root')
  root.frame = { x: 0, y: 0, width: 320, height: 640 }
  const controller = new FakeController(root)
  const app = mount(controller)
  let renders = 0

  function Probe() {
    renders += 1
    useLayoutEffect(() => {}, [])
    return (
      <View layout={{ position: 'absolute', left: 0, right: 0, top: 100, height: 200 }}>
        <KeyboardAvoidingView>
          <View layout={{ height: 50 }} />
        </KeyboardAvoidingView>
      </View>
    )
  }

  app.render(<Probe />)
  const before = renders
  controller.emitKeyboard(80, 120)
  expect(renders).toBe(before)
  controller.emitKeyboard(120, 120)
  expect(renders).toBe(before + 1)
})
