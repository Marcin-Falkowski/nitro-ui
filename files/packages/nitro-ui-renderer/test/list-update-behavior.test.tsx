import { expect, test } from 'bun:test'
import { createContext, memo, useContext, useState, type ReactNode } from 'react'
import type { HybridObject } from 'nitro-core'
import type { View as NativeView, CornerCurve } from '../src/specs/View.nitro'
import type { Corner } from '../src/specs/Corner'
import type { Frame } from '../src/specs/Frame'
import type { GestureRecognizer } from '../src/specs/Gestures/GestureRecognizer.nitro'
import type { ListItemDescriptor, ListView as NativeListView } from '../src/specs/ListView.nitro'
import type { ListItem } from '../src/components/List/ListDataSource'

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
  setTranslation(x: number, y: number, z: number) { this.translation = { x: x, y: y, z: z } }
  setScale(x: number, y: number, z: number) { this.scale = { x: x, y: y, z: z } }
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

class AnimatedFakeListView extends FakeView implements Pick<NativeListView, 'applySnapshot' | 'clearDataSource' | 'clearRefreshControl' | 'setRefreshControl'> {
  showsVerticalScrollIndicator = true
  showsHorizontalScrollIndicator = true
  descriptors: ListItemDescriptor[] = []
  renderCell?: Parameters<NativeListView['applySnapshot']>[2]
  cells = new Map<number, { content: FakeView; itemId: string }>()
  applyCount = 0
  completeApply?: () => void

  constructor() { super('list') }
  setHorizontal(_horizontal: boolean) {}
  setEstimatedItemSize(_size?: number) {}
  applySnapshot(items: ListItemDescriptor[], animated: boolean, render: Parameters<NativeListView['applySnapshot']>[2], onApplied: () => void) {
    this.applyCount += 1
    this.descriptors = items
    this.renderCell = render
    if (animated) {
      this.completeApply = onApplied
    } else {
      onApplied()
    }
  }
  finishApply() {
    const done = this.completeApply
    if (done === undefined) throw new Error('Missing pending animated apply')
    this.completeApply = undefined
    done()
  }
  requestCellByItemId(cellId: number, itemId: string, content: FakeView, index = 0) {
    const render = this.renderCell
    if (render === undefined) throw new Error('Missing list snapshot')
    this.cells.set(cellId, { content, itemId })
    render(cellId, content, itemId, index)
  }
  refreshCallback: (() => void) | undefined
  setRefreshControl(onRefresh: () => void) { this.refreshCallback = onRefresh }
  clearRefreshControl() { this.refreshCallback = undefined }
  clearDataSource() {
    this.renderCell = undefined
    this.cells.clear()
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
    if (property in target) { const value: unknown = Reflect.get(target, property); return value }
    if (typeof property === 'string' && property.startsWith('NLSet')) return () => {}
    return property
  },
})
Object.defineProperty(globalThis, 'nitroLayout', { value: layoutMock, configurable: true })
Object.defineProperty(globalThis, '__DEV__', { value: true, configurable: true })

await import('./setup')
const { mock } = await import('bun:test')
mock.module('../src/hybrids', () => ({
  Application: { createView: () => new FakeView('view') },
  Label: FakeLabel,
}))
mock.module('../src/specs/ListView.nitro', () => ({ ListView: AnimatedFakeListView }))
const { createNitroRenderer } = await import('../src/NitroRendererHostConfig')
const { RendererContext } = await import('../src/contexts/RendererContext')
const { Text } = await import('../src/components/Text')
const { List } = await import('../src/components/List/List')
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
    },
  }
}
function listView(): AnimatedFakeListView {
  const view = created.find(view => view instanceof AnimatedFakeListView)
  if (view instanceof AnimatedFakeListView) return view
  throw new Error('Expected a native list')
}
function texts(view: FakeView): string[] {
  const result: string[] = []
  if (view.text != null) result.push(view.text)
  for (const child of view.children) result.push(...texts(child))
  return result
}

test('non-removing data update does not force existing cells to re-render after apply completes', () => {
  type Types = { row: { title: string } }
  const app = mount()
  const source = createListDataSource<Types>()
  source.replaceData([
    { key: 'a', type: 'row', data: { title: 'A' }, height: 60 },
    { key: 'b', type: 'row', data: { title: 'B' }, height: 60 },
  ])
  const renders: string[] = []
  const Theme = createContext('missing')
  const Row = memo(function Row({ item }: { item: ListItem<Types> }) {
    renders.push(item.data.title)
    const theme = useContext(Theme)
    const [initial] = useState(item.data.title)
    return <Text>{`${theme}:${item.data.title}:${initial}`}</Text>
  })
  const renderers = { row: ({ item }: { item: ListItem<Types> }) => <Row key={item.key} item={item} /> }
  app.render(<Theme value='dark'><List dataSource={source} renderers={renderers} /></Theme>)
  const list = listView()
  const cell = new FakeView('cell')
  list.requestCellByItemId(1, list.descriptors[0]!.id, cell, 0)
  expect(renders).toEqual(['A'])
  renders.length = 0

  source.replaceData([
    { key: 'a', type: 'row', data: { title: 'A2' }, height: 60 },
    { key: 'b', type: 'row', data: { title: 'B' }, height: 60 },
  ])
  expect(texts(cell)).toEqual(['dark:A2:A'])
  expect(renders).toEqual(['A2'])
  renders.length = 0
  expect(list.applyCount).toBe(2)
})

test('animated removal still serves outgoing cell requests from previous snapshot', () => {
  type Types = { row: { title: string } }
  const app = mount()
  const source = createListDataSource<Types>()
  source.replaceData([
    { key: 'a', type: 'row', data: { title: 'A' }, height: 60 },
    { key: 'b', type: 'row', data: { title: 'B' }, height: 60 },
  ])
  const Row = ({ item }: { item: ListItem<Types> }) => <Text>{item.data.title}</Text>
  const renderers = { row: ({ item }: { item: ListItem<Types> }) => <Row key={item.key} item={item} /> }
  app.render(<List dataSource={source} renderers={renderers} />)
  const list = listView()
  const firstId = list.descriptors[0]!.id
  const oldCell = new FakeView('cell')
  list.requestCellByItemId(1, firstId, oldCell, 0)
  expect(texts(oldCell)).toEqual(['A'])

  source.replaceData([
    { key: 'b', type: 'row', data: { title: 'B' }, height: 60 },
  ], true)

  const outgoingCell = new FakeView('cell')
  list.requestCellByItemId(2, firstId, outgoingCell, 0)
  expect(texts(outgoingCell)).toEqual(['A'])

  list.finishApply()
})

test('replaceData without comparators still changes visible rows with same identities', () => {
  type Types = { row: { title: string } }
  const app = mount()
  const source = createListDataSource<Types>()
  source.replaceData([{ key: 'a', type: 'row', data: { title: 'A' }, height: 60 }])
  const renders: string[] = []
  const Row = ({ item }: { item: ListItem<Types> }) => {
    renders.push(item.data.title)
    return <Text>{item.data.title}</Text>
  }
  const renderers = { row: ({ item }: { item: ListItem<Types> }) => <Row key={item.key} item={item} /> }
  app.render(<List dataSource={source} renderers={renderers} />)
  const list = listView()
  const cell = new FakeView('cell')
  list.requestCellByItemId(1, list.descriptors[0]!.id, cell, 0)
  expect(texts(cell)).toEqual(['A'])
  renders.length = 0

  source.replaceData([{ key: 'a', type: 'row', data: { title: 'A2' }, height: 60 }])
  expect(texts(cell)).toEqual(['A2'])
  expect(renders).toEqual(['A2'])
})
