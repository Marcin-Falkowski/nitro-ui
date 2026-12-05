import { expect, mock, test } from 'bun:test'
import { createRef, type ReactNode } from 'react'
import type { HybridObject } from 'nitro-core'
import type { View as NativeView, CornerCurve } from '../src/specs/View.nitro'
import type { Corner } from '../src/specs/Corner'
import type { Frame } from '../src/specs/Frame'
import type { GestureRecognizer } from '../src/specs/Gestures/GestureRecognizer.nitro'
import type { ScrollEvent } from '../src/specs/ScrollEvent'
import type { ListItemDescriptor, ListView as NativeListView } from '../src/specs/ListView.nitro'
import type { ScrollView as NativeScrollView } from '../src/specs/ScrollView.nitro'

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

class FakeLabel extends FakeView {
  constructor() { super('text') }
}

class FakeListView extends FakeView implements Pick<NativeListView, 'applySnapshot' | 'clearDataSource' | 'clearRefreshControl' | 'setRefreshControl' | 'setOnScroll'> {
  showsVerticalScrollIndicator = true
  showsHorizontalScrollIndicator = true
  descriptors: ListItemDescriptor[] = []
  renderCell?: Parameters<NativeListView['applySnapshot']>[2]
  cells = new Map<number, { content: FakeView; itemId: string }>()
  setOnScroll = mock((_callback?: (event: ScrollEvent) => void) => {})
  constructor() { super('list') }
  setHorizontal(_horizontal: boolean) {}
  setEstimatedItemSize(_size?: number) {}
  applySnapshot(items: ListItemDescriptor[], _animated: boolean, render: Parameters<NativeListView['applySnapshot']>[2], onApplied: () => void) {
    this.descriptors = items
    this.renderCell = render
    onApplied()
  }
  setRefreshControl(_onRefresh: () => void) {}
  clearRefreshControl() {}
  clearDataSource() {
    this.renderCell = undefined
    this.cells.clear()
  }
}

class FakeScrollView extends FakeView implements Pick<NativeScrollView, 'setOnScroll'> {
  setOnScroll = mock((_callback?: (event: ScrollEvent) => void) => {})
  showsVerticalScrollIndicator = true
  showsHorizontalScrollIndicator = true
  contentInsetAdjustmentBehavior = 'automatic' as const
  isNestedScrollingEnabled = undefined
  constructor() { super('scroll') }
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
Object.defineProperty(globalThis, 'nitroLayout', { value: layoutMock, configurable: true })
Object.defineProperty(globalThis, 'NitroModulesProxy', { value: {}, configurable: true })

mock.module('../src/hybrids', () => ({
  Application: { createView: () => new FakeView('view') },
  Label: FakeLabel,
  ScrollView: FakeScrollView,
  ScrollViewContent: class FakeScrollViewContent extends FakeView { constructor() { super('scroll-content') } },
}))
mock.module('../src/specs/ListView.nitro', () => ({ ListView: FakeListView }))
mock.module('nitro-ui-core', () => ({ Platform: { OS: 'android' } }))

const { createNitroRenderer } = await import('../src/NitroRendererHostConfig')
const { RendererContext } = await import('../src/contexts/RendererContext')
const { List } = await import('../src/components/List/List')
const { ScrollView } = await import('../src/components/ScrollView')
const { ScrollViewContent } = await import('../src/components/ScrollViewContent')
const { createListDataSource } = await import('../src/components/List/ListDataSource')

function mount() {
  const root = new FakeView('root')
  const renderer = createNitroRenderer(root)
  const reconciler = renderer.reconciler
  const fail = (error: unknown) => { throw error }
  const fiber = reconciler.createContainer({ rootView: root }, 1, null, false, false, 'test', fail, fail, fail, () => {}, null)
  return {
    render(content: ReactNode) {
      const element = <RendererContext value={renderer}>{content}</RendererContext>
      reconciler.updateContainerSync(element, fiber, null, null)
      reconciler.flushSyncWork()
      reconciler.flushPassiveEffects()
    },
    unmount() {
      reconciler.updateContainerSync(null, fiber, null, null)
      reconciler.flushSyncWork()
      reconciler.flushPassiveEffects()
    },
  }
}

function listView(): FakeListView {
  const view = [...created].reverse().find(view => view instanceof FakeListView)
  if (view instanceof FakeListView) return view
  throw new Error('Expected a native list')
}
function scrollView(): FakeScrollView {
  const view = [...created].reverse().find(view => view instanceof FakeScrollView)
  if (view instanceof FakeScrollView) return view
  throw new Error('Expected a native scroll view')
}

test('List sets, updates, and clears onScroll', () => {
  const app = mount()
  type Types = { row: { title: string } }
  const source = createListDataSource<Types>()
  source.replaceData([{ key: 'a', type: 'row', data: { title: 'A' }, height: 60 }])
  const renderers = { row: ({ item }: { item: { data: { title: string } } }) => item.data.title }
  const first = mock((_event: ScrollEvent) => {})
  const second = mock((_event: ScrollEvent) => {})

  app.render(<List dataSource={source} renderers={renderers} onScroll={first} />)
  const native = listView()
  expect(native.setOnScroll.mock.calls).toEqual([[first]])

  app.render(<List dataSource={source} renderers={renderers} onScroll={second} />)
  expect(native.setOnScroll.mock.calls).toEqual([[first], [undefined], [second]])

  app.unmount()
  expect(native.setOnScroll.mock.calls.at(-1)).toEqual([undefined])
})

test('ScrollView sets onScroll, updates it, clears it, and forwards the native ref', () => {
  const app = mount()
  const ref = createRef<FakeScrollView>()
  const first = mock((_event: ScrollEvent) => {})
  const second = mock((_event: ScrollEvent) => {})

  app.render(
    <ScrollView ref={ref as never} onScroll={first}>
      <ScrollViewContent />
    </ScrollView>,
  )

  const native = scrollView()
  expect(ref.current).toBe(native)
  expect(native.setOnScroll.mock.calls).toEqual([[first]])

  app.render(
    <ScrollView ref={ref as never} onScroll={second}>
      <ScrollViewContent />
    </ScrollView>,
  )
  expect(ref.current).toBe(native)
  expect(native.setOnScroll.mock.calls).toEqual([[first], [undefined], [second]])

  app.unmount()
  expect(ref.current).toBeNull()
  expect(native.setOnScroll.mock.calls.at(-1)).toEqual([undefined])
})
