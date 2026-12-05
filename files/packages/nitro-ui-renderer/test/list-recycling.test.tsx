import { afterAll, beforeEach, expect, mock, test } from 'bun:test'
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

class FakeListView extends FakeView implements Pick<NativeListView, 'applySnapshot' | 'clearDataSource' | 'clearRefreshControl' | 'setRefreshControl'> {
  showsVerticalScrollIndicator = true
  showsHorizontalScrollIndicator = true
  descriptors: ListItemDescriptor[] = []
  renderCell?: Parameters<NativeListView['applySnapshot']>[2]
  cells = new Map<number, { content: FakeView; itemId: string }>()

  constructor() { super('list') }
  setHorizontal(_horizontal: boolean) {}
  setEstimatedItemSize(_size?: number) {}
  applySnapshot(items: ListItemDescriptor[], _animated: boolean, render: Parameters<NativeListView['applySnapshot']>[2], onApplied: () => void) {
    const previous = new Map<string, number>()
    for (const item of this.descriptors) previous.set(item.id, item.version)
    this.descriptors = items
    this.renderCell = render
    for (const [index, item] of items.entries()) {
      if (previous.get(item.id) === item.version) continue
      for (const [cellId, cell] of this.cells) {
        if (cell.itemId === item.id) render(cellId, cell.content, item.id, index)
      }
    }
    onApplied()
  }
  requestCell(cellId: number, index: number, content: FakeView) {
    const item = this.descriptors[index]
    const render = this.renderCell
    if (item === undefined || render === undefined) throw new Error('Missing list snapshot')
    this.cells.set(cellId, { content: content, itemId: item.id })
    render(cellId, content, item.id, index)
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
    nodeFor(child).owner = parent
    children.splice(index, 0, child)
  },
  NLRemoveChild(parent: number, child: number) {
    const children = nodeFor(parent).children
    const index = children.indexOf(child)
    if (index >= 0) children.splice(index, 1)
    nodeFor(child).owner = undefined
  },
  NLMeasureRoot(root: number) {
    applyTestFrames(root)
    return { width: 320, height: 60 }
  },
  NLLayoutRoot(root: number) {
    applyTestFrames(root)
  },
}
;(globalThis as { __NitroLayout?: unknown }).__NitroLayout = layoutImpl
;(globalThis as { __NitroModules?: Record<string, unknown> }).__NitroModules = {
  View: { createView() { return new FakeView('view') } },
  Text: { createText() { return new FakeLabel() } },
  ListView: {
    createListView() {
      return new FakeListView()
    },
  },
}

beforeEach(() => {
  nodes.clear()
  created.length = 0
  nextNode = 1
})

afterAll(() => {
  mock.restore()
})

function texts(view: FakeView): string[] {
  const own = view.text === undefined ? [] : [view.text]
  return own.concat(...view.children.map(texts))
}

const { createRoot, Root, RendererContext, Text, List, createListDataSource } = await import('../src')
const AppContext = createContext<Root | undefined>(undefined)
function App({ children }: { children?: ReactNode }) {
  const [root] = useState(() => createRoot(new FakeView('root')))
  return <AppContext.Provider value={root}><RendererContext value={root.renderer}>{children}</RendererContext></AppContext.Provider>
}

function mount() {
  let root: Root | undefined
  function Capture() {
    root = useContext(AppContext)
    return null
  }
  const appRoot = createRoot(new FakeView('app'))
  appRoot.render(<App><Capture /></App>)
  if (root === undefined) throw new Error('Missing test root')
  return {
    render(node: ReactNode) { root!.render(node) },
    unmount() { root!.render(null); appRoot.render(null) },
  }
}

function listView() {
  const list = created.findLast(view => view instanceof FakeListView)
  if (!(list instanceof FakeListView)) throw new Error('Expected a list view')
  return list
}

test('equivalent replacements skip native and later binds read the new payloads', () => {
  const app = mount()
  type Types = { row: { title: string; revision: number } }
  const source = createListDataSource<Types>({
    isContentEqualByType: { row: (previous, next) => previous.data.title === next.data.title },
  })
  function rows(revision: number): ListItem<Types>[] {
    return ['A', 'B', 'C'].map(title => ({ key: title, type: 'row', data: { title: title, revision: revision }, height: 60 }))
  }
  const initial = rows(0)
  source.replaceData(initial)
  const renderers = { row: ({ item }: { item: ListItem<Types> }) => <Text>{`${item.data.title}:${item.data.revision}`}</Text> }
  app.render(<List dataSource={source} renderers={renderers} />)
  const list = listView()
  const first = new FakeView('cell')
  list.requestCell(0, 0, first)
  const applied = list.descriptors

  const equivalent = rows(1)
  source.replaceData(equivalent)
  expect(list.descriptors).toBe(applied)
  expect(texts(first)).toEqual(['A:0'])
  const second = new FakeView('cell')
  list.requestCell(1, 1, second)
  expect(texts(second)).toEqual(['B:1'])

  source.replaceData(rows(2))
  expect(list.descriptors).toBe(applied)
  expect(texts(first)).toEqual(['A:0'])
  const third = new FakeView('cell')
  list.requestCell(2, 2, third)
  expect(texts(third)).toEqual(['C:2'])

  const changed = rows(3)
  changed[0] = { key: 'A', type: 'row', data: { title: 'Changed', revision: 3 }, height: 60 }
  source.replaceData(changed)
  expect(list.descriptors).not.toBe(applied)
  expect(texts(first)).toEqual(['Changed:3'])
  app.unmount()
})
