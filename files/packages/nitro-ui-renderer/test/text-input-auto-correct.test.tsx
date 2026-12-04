import { afterAll, beforeEach, expect, mock, test } from 'bun:test'
import type { HybridObject } from 'nitro-core'
import type { View as NativeView, CornerCurve } from '../src/specs/View.nitro'
import type { Corner } from '../src/specs/Corner'
import type { Frame } from '../src/specs/Frame'
import type { GestureRecognizer } from '../src/specs/Gestures/GestureRecognizer.nitro'

class FakeView implements NativeView {
  clipsToBounds = false
  readonly layoutNodePtr = nextNode++
  frame: Frame = { x: 0, y: 0, width: 320, height: 60 }
  children: FakeView[] = []
  opacity = 1
  cornerRadius = 0
  cornerCurve: CornerCurve = 'circular'
  maskedCorners: Corner[] = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight']
  safeAreaInsets = { top: 0, right: 0, bottom: 0, left: 0 }
  isUserInteractionEnabled = true

  appendChild(child: NativeView) { this.children.push(child as FakeView) }
  insertBefore(child: NativeView, before: NativeView) {
    const index = this.children.indexOf(before as FakeView)
    if (index < 0) throw new Error('Missing reference child')
    this.children.splice(index, 0, child as FakeView)
  }
  removeChild(child: NativeView) {
    this.children = this.children.filter(candidate => candidate !== child)
  }
  getFrame() { return this.frame }
  setFrame(value: Frame) { this.frame = value }
  setHidden(_hidden: boolean) {}
  setBackgroundColor(_value?: number) {}
  setBorderColor(_value?: number) {}
  setTranslation(_x: number, _y: number, _z: number) {}
  setScale(_x: number, _y: number, _z: number) {}
  setRotation(_degrees: number) {}
  setGestureRecognizers(_recognizers?: GestureRecognizer[]) {}
  afterUpdate() {}
  animate(): never { throw new Error('unused') }
  animateSpring(): never { throw new Error('unused') }
  equals(other: HybridObject) { return other === this }
  dispose() {}
}

class FakeTextInput extends FakeView {
  text = ''
  placeholder: string | undefined
  autoCorrect: boolean | undefined = undefined
  beforeChange?: (edit: { currentText: string; proposedText: string }) => string
  layoutListeners = new Set<() => void>()
  textListeners = new Set<(change: { text: string; selectedTextRange?: unknown; markedTextRange?: unknown }) => void>()
  selectionListeners = new Set<(change: { text: string; selectedTextRange?: unknown; markedTextRange?: unknown }) => void>()

  constructor(readonly multiline: boolean) { super() }
  get selectedTextRange() { return undefined }
  get markedTextRange() { return undefined }
  get isFocused() { return false }
  setText(text: string) { this.text = text }
  setOnBeforeTextChange(callback: ((edit: { currentText: string; proposedText: string }) => string) | undefined) {
    this.beforeChange = callback
  }
  focus() { return true }
  blur() { return true }
  addOnTextChangedListener(listener: (change: { text: string; selectedTextRange?: unknown; markedTextRange?: unknown }) => void) {
    this.textListeners.add(listener)
    return { remove: () => this.textListeners.delete(listener) }
  }
  addOnSelectionChangedListener(listener: (change: { text: string; selectedTextRange?: unknown; markedTextRange?: unknown }) => void) {
    this.selectionListeners.add(listener)
    return { remove: () => this.selectionListeners.delete(listener) }
  }
  addOnLayoutInvalidatedListener(listener: () => void) {
    this.layoutListeners.add(listener)
    return { remove: () => this.layoutListeners.delete(listener) }
  }
}

let nextNode = 1
const createdInputs: FakeTextInput[] = []
const nodes = new Map<number, { children: number[] }>()

const layoutImpl = {
  NLNullNode() { return 0 },
  NLNodeFromHandle(pointer: number) { return pointer },
  NLChildCount(pointer: number) { return nodes.get(pointer)?.children.length ?? 0 },
  NLFirstChild(pointer: number) { return nodes.get(pointer)?.children[0] ?? 0 },
  NLAppendChild(parent: number, child: number) {
    const parentNode = nodes.get(parent)
    const childNode = nodes.get(child)
    if (parentNode == null || childNode == null) throw new Error('Unknown layout node')
    parentNode.children.push(child)
  },
  NLInsertBefore(parent: number, child: number, before: number) {
    const parentNode = nodes.get(parent)
    if (parentNode == null) throw new Error('Unknown layout node')
    const index = parentNode.children.indexOf(before)
    if (index < 0) throw new Error('Missing reference child')
    parentNode.children.splice(index, 0, child)
  },
  NLRemoveChild(parent: number, child: number) {
    const parentNode = nodes.get(parent)
    if (parentNode == null) throw new Error('Unknown layout node')
    parentNode.children = parentNode.children.filter(value => value !== child)
  },
  NLSolve() {},
  NLApplyLayout() {},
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
  if (originalLayout === undefined) Reflect.deleteProperty(globalThis, 'nitroLayout')
  else Object.defineProperty(globalThis, 'nitroLayout', originalLayout)
})

mock.module('../src/hybrids', () => ({
  Application: {
    createView() {
      const view = new FakeView()
      nodes.set(view.layoutNodePtr, { children: [] })
      return view
    },
    createTextInput(multiline: boolean) {
      const input = new FakeTextInput(multiline)
      nodes.set(input.layoutNodePtr, { children: [] })
      createdInputs.push(input)
      return input
    },
  },
}))

const { createNitroRenderer } = await import('../src/NitroRendererHostConfig')
const { RendererContext } = await import('../src/contexts/RendererContext')
const { RootLayoutContext } = await import('../src/contexts/RootLayoutContext')
const React = await import('react')
const { TextInput } = await import('../src/components/TextInput/TextInput')

function mount(element: React.ReactNode) {
  const root = new FakeView()
  nodes.set(root.layoutNodePtr, { children: [] })
  const renderer = createNitroRenderer(root)
  const reconciler = renderer.reconciler
  const fail = (error: unknown) => { throw error }
  const fiber = reconciler.createContainer({ rootView: root }, 1, null, false, false, 'test', fail, fail, fail, () => {}, null)
  const wrapped = (
    <RendererContext value={renderer}>
      <RootLayoutContext value={renderer.requestLayout}>{element}</RootLayoutContext>
    </RendererContext>
  )
  reconciler.updateContainerSync(wrapped, fiber, null, null)
  reconciler.flushSyncWork()
}

beforeEach(() => {
  createdInputs.length = 0
  nodes.clear()
  nextNode = 1
})

test('TextInput forwards autoCorrect=false to the native input', () => {
  mount(<TextInput autoCorrect={false} placeholder='Username' />)
  expect(createdInputs).toHaveLength(1)
  expect(createdInputs[0]?.autoCorrect).toBe(false)
})
