import { afterAll, beforeEach, expect, mock, test } from 'bun:test'
import type { HybridObject } from 'nitro-core'
import type { View as NativeView, CornerCurve, AccessibilityRole, AccessibilityCheckedState } from '../src/specs/View.nitro'
import type { Corner } from '../src/specs/Corner'
import type { Frame } from '../src/specs/Frame'
import type { GestureRecognizer } from '../src/specs/Gestures/GestureRecognizer.nitro'
import { RendererContext } from '../src/contexts/RendererContext'
import { createNitroRenderer } from '../src/NitroRendererHostConfig'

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
  frame: Frame = { x: 0, y: 0, width: 320, height: 60 }
  parent?: FakeView
  children: FakeView[] = []
  backgroundColor?: number
  borderWidth?: number
  borderColor?: number
  opacity = 1
  cornerRadius = 0
  cornerCurve: CornerCurve = 'circular'
  maskedCorners: Corner[] = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight']
  safeAreaInsets = { top: 0, right: 0, bottom: 0, left: 0 }
  isUserInteractionEnabled = true
  accessible = false
  ariaLabel?: string
  accessibilityHint?: string
  role?: AccessibilityRole
  ariaDisabled = false
  ariaSelected = false
  ariaChecked?: AccessibilityCheckedState
  ariaExpanded?: boolean
  ariaBusy = false
  ariaHidden = false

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
  setTranslation(_x: number, _y: number, _z: number) {}
  setScale(_x: number, _y: number, _z: number) {}
  setRotation(_degrees: number) {}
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
    if (index < 0) throw new Error('Missing reference child')
    nodeFor(child).owner = parent
    children.splice(index, 0, child)
  },
  NLRemoveChild(parent: number, child: number) {
    if (nodeFor(child).owner === parent) detachNode(child)
  },
  NLSolve() {},
  NLApplyLayout: applyTestFrames,
}

const layoutMock = new Proxy(layoutImpl, {
  get(target, property): unknown {
    if (property in target) return Reflect.get(target, property)
    if (typeof property === 'string' && property.startsWith('NLSet')) return () => {}
    return property
  },
})

const originalLayout = Object.getOwnPropertyDescriptor(globalThis, 'nitroLayout')
Object.defineProperty(globalThis, 'nitroLayout', { value: layoutMock, configurable: true })

afterAll(() => {
  if (originalLayout === undefined) {
    Reflect.deleteProperty(globalThis, 'nitroLayout')
  } else {
    Object.defineProperty(globalThis, 'nitroLayout', originalLayout)
  }
})

mock.module('../src/hybrids', () => ({
  Application: { createView: () => new FakeView('view') },
}))

function mount(root: FakeView) {
  const renderer = createNitroRenderer(root)
  const reconciler = renderer.reconciler
  const fail = (error: unknown) => { throw error }
  const fiber = reconciler.createContainer({ rootView: root }, 1, null, false, false, 'test', fail, fail, fail, () => {}, null)
  return {
    render(content: React.ReactNode) {
      const element = <RendererContext value={renderer}>{content}</RendererContext>
      reconciler.updateContainerSync(element, fiber, null, null)
      reconciler.flushSyncWork()
    },
    unmount() {
      reconciler.updateContainerSync(null, fiber, null, null)
      reconciler.flushSyncWork()
      reconciler.flushPassiveEffects()
    },
  }
}

let rootView: FakeView

beforeEach(() => {
  nodes.clear()
  nextNode = 1
  rootView = new FakeView('root')
})

test('aria-hidden sets native ariaHidden to true', async () => {
  const { createElement } = await import('react')
  const app = mount(rootView)

  app.render(createElement('View', { 'aria-hidden': true }))

  expect(rootView.children).toHaveLength(1)
  expect(rootView.children[0]?.ariaHidden).toBe(true)
  app.unmount()
})

test('aria-hidden resets to false when prop is removed', async () => {
  const { createElement } = await import('react')
  const app = mount(rootView)

  app.render(createElement('View', { 'aria-hidden': true }))
  expect(rootView.children[0]?.ariaHidden).toBe(true)

  app.render(createElement('View', {}))
  expect(rootView.children[0]?.ariaHidden).toBe(false)
  app.unmount()
})
