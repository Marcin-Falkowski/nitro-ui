import { afterAll, beforeEach, expect, mock, test } from 'bun:test'
import { createElement } from 'react'
import type { HybridObject } from 'nitro-core'
import type { Frame } from '../src/specs/Frame'
import type { GestureRecognizer } from '../src/specs/Gestures/GestureRecognizer.nitro'
import type { View as NativeView, CornerCurve } from '../src/specs/View.nitro'
import { stylePropSetters } from '../src/StylePropSetters'

class FakeView implements NativeView {
  clipsToBounds = false
  readonly layoutNodePtr = 1
  frame: Frame = { x: 0, y: 0, width: 10, height: 10 }
  opacity = 1
  cornerRadius = 0
  cornerCurve: CornerCurve = 'circular'
  maskedCorners = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'] as const
  safeAreaInsets = { top: 0, right: 0, bottom: 0, left: 0 }
  translation = { x: 0, y: 0, z: 0 }
  scale = { x: 1, y: 1, z: 1 }
  rotation = 0
  isUserInteractionEnabled = true
  appendChild(_value: NativeView) {}
  insertBefore(_value: NativeView, _beforeValue: NativeView) {}
  removeChild(_value: NativeView) {}
  getFrame() { return this.frame }
  getFrameInWindow() { return this.frame }
  setFrame(value: Frame) { this.frame = value }
  setHidden(_hidden: boolean) {}
  setBackgroundColor(_value?: number) {}
  setBorderColor(_value?: number) {}
  setTranslation(x: number, y: number, z: number) { this.translation = { x, y, z } }
  setScale(x: number, y: number, z: number) { this.scale = { x, y, z } }
  setRotation(degrees: number) { this.rotation = degrees }
  setGestureRecognizers(_recognizers?: GestureRecognizer[]) {}
  afterUpdate() {}
  animate(): never { throw new Error('unused in test') }
  animateSpring(): never { throw new Error('unused in test') }
  equals(other: HybridObject) { return other === this }
  dispose() {}
}

type Style = Parameters<typeof stylePropSetters.get<'scale'> extends never ? never : never>

function applyStyle(view: FakeView, props: Record<string, unknown>, previousProps?: Record<string, unknown>) {
  for (const key of Object.keys(props)) {
    stylePropSetters.get(key as never)?.(view, props as never, key, previousProps as never)
  }
}

beforeEach(() => {
  mock.restore()
})

afterAll(() => {
  mock.restore()
})

test('scaleX override keeps z at 1 when scaleZ is omitted', () => {
  const view = new FakeView()
  applyStyle(view, { scaleX: 2 })
  expect(view.scale).toEqual({ x: 2, y: 1, z: 1 })
})

test('scaleY override keeps z at 1 when scaleZ is omitted', () => {
  const view = new FakeView()
  applyStyle(view, { scaleY: 3 })
  expect(view.scale).toEqual({ x: 1, y: 3, z: 1 })
})

test('uniform scale still applies to all axes', () => {
  const view = new FakeView()
  applyStyle(view, { scale: 4 })
  expect(view.scale).toEqual({ x: 4, y: 4, z: 4 })
})

test('explicit scaleZ is preserved alongside scaleX and scaleY', () => {
  const view = new FakeView()
  applyStyle(view, { scaleX: 2, scaleY: 3, scaleZ: 5 })
  expect(view.scale).toEqual({ x: 2, y: 3, z: 5 })
})

test('scaleX override beats uniform scale while z stays at 1', () => {
  const view = new FakeView()
  applyStyle(view, { scale: 4, scaleX: 2 })
  expect(view.scale).toEqual({ x: 2, y: 4, z: 1 })
})
