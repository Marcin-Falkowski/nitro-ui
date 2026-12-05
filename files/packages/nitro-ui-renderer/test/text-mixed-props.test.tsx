import { expect, test } from 'bun:test'
import React from 'react'
import { createNitroRenderer } from '../src/NitroRendererHostConfig'
import type { View as NativeView, CornerCurve } from '../src/specs/View.nitro'
import type { Corner } from '../src/specs/Corner'
import type { Frame } from '../src/specs/Frame'
import type { GestureRecognizer } from '../src/specs/Gestures/GestureRecognizer.nitro'
import { Text } from '../src/components/Text'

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
  text?: string
  runs?: unknown
  color?: number
  fontSize?: number
  fontWeight?: string
  font?: unknown
  textAlign?: string
  lineHeight?: number
  numberOfLines?: number
  ellipsizeMode?: string
  textDecorationLine?: string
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
  equals(other: unknown) { return other === this }
  dispose() {}
}

class FakeLabel extends FakeView {
  constructor() { super('text') }
}

function detachNode(pointer: number) {
  const child = nodeFor(pointer)
  if (child.owner === undefined) return
  const parent = nodeFor(child.owner)
  parent.children = parent.children.filter(value => value !== pointer)
  child.owner = undefined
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
  NLMarkDirty(_pointer: number) {},
}

Object.assign(globalThis, {
  nitroLayout: layoutImpl,
  NLRow: 1,
  NLColumn: 2,
  NLFlexStart: 1,
  NLCenter: 2,
  NLFlexEnd: 3,
  NLStretch: 4,
  NLSpaceBetween: 5,
  NLSpaceAround: 6,
  NLSpaceEvenly: 7,
  NLAuto: 1,
  NLPoints: 2,
  NLPercent: 3,
  NLUndefined: 4,
  NLVisible: 1,
  NLHidden: 2,
  NLScroll: 3,
  NLStatic: 1,
  NLRelative: 2,
  NLAbsolute: 3,
  NLDisplayFlex: 1,
  NLDisplayNone: 2,
  NLNoWrap: 1,
  NLWrap: 2,
  NLWrapReverse: 3,
})

test('mixed text prop and nested styled child keeps text prop content', () => {
  const root = new FakeView('root')
  const renderer = createNitroRenderer(root)

  renderer.render(
    React.createElement(Text, {
      text: 'Hello ',
      children: React.createElement(Text, { fontWeight: 'bold' }, 'world'),
    })
  )

  expect(root.children).toHaveLength(1)
  const label = root.children[0] as FakeLabel
  expect(label.runs).toEqual([
    { text: 'Hello ' },
    { text: 'world', fontWeight: 'bold' },
  ])
})
