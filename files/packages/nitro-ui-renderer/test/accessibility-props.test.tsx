import { afterAll, beforeEach, expect, mock, test } from 'bun:test'
import React from 'react'
import { render, Text, TextInput, View } from '../src'
import { Application, Label, ViewController } from '../src/hybrids'
import type { HybridObject } from 'nitro-core'
import type { View as NativeView, CornerCurve } from '../src/specs/View.nitro'
import type { Corner } from '../src/specs/Corner'
import type { Frame } from '../src/specs/Frame'
import type { GestureRecognizer } from '../src/specs/Gestures/GestureRecognizer.nitro'

function fakeView(view: NativeView | undefined): FakeView {
  if (view instanceof FakeView) return view
  throw new Error('Expected a test native view')
}

class FakeView implements NativeView {
  clipsToBounds = false
  readonly layoutNodePtr = 1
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
  translation = { x: 1, y: 1, z: 1 }
  scale = { x: 1, y: 1, z: 1 }
  rotation = 0
  isUserInteractionEnabled = true
  accessible = false
  ariaLabel?: string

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
  text?: string
  color = 0x000000ff
  fontSize = 17
  fontWeight = 'regular' as const
  lineHeight?: number
  textAlign?: 'auto' | 'left' | 'right' | 'center' | 'justify'
  numberOfLines = 0
  ellipsizeMode = 'tail' as const
  font?: unknown
}

class FakeTextInput extends FakeView {
  text = ''
  placeholder?: string
  setText(value: string) { this.text = value }
  addOnLayoutInvalidatedListener() { return { remove() {} } }
  addOnTextChangedListener() { return { remove() {} } }
  setOnBeforeTextChange() {}
  addOnSelectionChangedListener() { return { remove() {} } }
}

const originalCreateViewController = ViewController.create
const originalCreateView = Application.createView
const originalCreateLabel = Label.create
const originalCreateTextInput = Application.createTextInput

beforeEach(() => {
  mock.restore()
  ViewController.create = (() => ({ view: new FakeView() })) as typeof ViewController.create
  Application.createView = (() => new FakeView()) as typeof Application.createView
  Label.create = (() => new FakeLabel()) as typeof Label.create
  Application.createTextInput = ((_multiline: boolean) => new FakeTextInput()) as typeof Application.createTextInput
})

afterAll(() => {
  ViewController.create = originalCreateViewController
  Application.createView = originalCreateView
  Label.create = originalCreateLabel
  Application.createTextInput = originalCreateTextInput
})

test('View accessible defaults false and aria-label forwards and clears', () => {
  const root = ViewController.create()
  const tree = render(<View accessible aria-label="group label" />, root)

  const native = root.view.children[0] as FakeView
  expect(native.accessible).toBe(true)
  expect(native.ariaLabel).toBe('group label')

  tree.render(<View />)
  expect(native.accessible).toBe(false)
  expect(native.ariaLabel).toBeUndefined()
})

test('Text defaults accessible true and can be disabled explicitly', () => {
  const root = ViewController.create()
  const tree = render(<Text>Inbox</Text>, root)

  const native = root.view.children[0] as FakeLabel
  expect(native.accessible).toBe(true)

  tree.render(<Text accessible={false}>Inbox</Text>)
  expect(native.accessible).toBe(false)
})

test('TextInput defaults accessible true and forwards aria-label', () => {
  const root = ViewController.create()
  render(<TextInput defaultValue="" onTextChanged={() => {}} aria-label="message field" />, root)

  const input = root.view.children[0] as FakeTextInput
  expect(input.accessible).toBe(true)
  expect(input.ariaLabel).toBe('message field')
})
