import { afterAll, beforeEach, expect, test } from 'bun:test'
import type { HybridObject } from 'nitro-core'
import type { View as NativeView, CornerCurve, AccessibilityRole, AccessibilityCheckedState } from '../src/specs/View.nitro'
import type { Corner } from '../src/specs/Corner'
import type { Frame } from '../src/specs/Frame'
import type { GestureRecognizer } from '../src/specs/Gestures/GestureRecognizer.nitro'

class FakeView implements NativeView {
  readonly layoutNodePtr = 1
  clipsToBounds = false
  frame: Frame = { x: 0, y: 0, width: 0, height: 0 }
  safeAreaInsets = { top: 0, right: 0, bottom: 0, left: 0 }
  backgroundColor?: number
  borderWidth?: number
  borderColor?: number
  opacity = 1
  cornerRadius = 0
  cornerCurve: CornerCurve = 'circular'
  maskedCorners: Corner[] = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight']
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

  appendChild(_value: NativeView) {}
  insertBefore(_value: NativeView, _beforeValue: NativeView) {}
  removeChild(_value: NativeView) {}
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
  animate(): never { throw new Error('not used in test') }
  animateSpring(): never { throw new Error('not used in test') }
  equals(other: HybridObject) { return other === this }
  dispose() {}
}

const view = new FakeView()

beforeEach(() => {
  view.ariaHidden = false
})

afterAll(() => {
  Reflect.deleteProperty(globalThis, 'view')
})

test('aria-hidden sets native ariaHidden to true', async () => {
  ;(globalThis as { view: NativeView }).view = view
  const { createElement } = await import('react')
  const { createRoot } = await import('../src')

  const root = createRoot(view)
  root.render(createElement('view', { 'aria-hidden': true }))

  expect(view.ariaHidden).toBe(true)
  root.unmount()
})

test('aria-hidden resets to false when prop is removed', async () => {
  ;(globalThis as { view: NativeView }).view = view
  const { createElement } = await import('react')
  const { createRoot } = await import('../src')

  const root = createRoot(view)
  root.render(createElement('view', { 'aria-hidden': true }))
  expect(view.ariaHidden).toBe(true)

  root.render(createElement('view', {}))
  expect(view.ariaHidden).toBe(false)
  root.unmount()
})
