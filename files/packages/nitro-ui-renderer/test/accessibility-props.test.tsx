import { expect, test } from 'bun:test'
import type { HybridObject } from 'nitro-core'
import type { View as NativeView, AccessibilityRole, AccessibilityCheckedState, CornerCurve } from '../src/specs/View.nitro'
import type { Corner } from '../src/specs/Corner'
import type { Frame } from '../src/specs/Frame'
import type { GestureRecognizer } from '../src/specs/Gestures/GestureRecognizer.nitro'
import { applyProps } from '../src/types/ViewPropsUpdater'
import { viewPropsSetters, type ViewProps } from '../src/ViewPropSetters'

class FakeView implements NativeView {
  readonly layoutNodePtr = 1
  frame: Frame = { x: 0, y: 0, width: 0, height: 0 }
  safeAreaInsets = { top: 0, right: 0, bottom: 0, left: 0 }
  clipsToBounds = false
  backgroundColor?: number
  borderWidth?: number
  borderColor?: number
  opacity = 1
  cornerRadius = 0
  cornerCurve: CornerCurve = 'circular'
  maskedCorners: Corner[] = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight']
  translation = { x: 0, y: 0, z: 0 }
  scale = { x: 1, y: 1, z: 1 }
  rotation = 0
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

  appendChild(_child: NativeView) {}
  insertBefore(_child: NativeView, _before: NativeView) {}
  removeChild(_child: NativeView) {}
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
  animate(): never { throw new Error('unused in test') }
  animateSpring(): never { throw new Error('unused in test') }
  equals(other: HybridObject) { return other === this }
  dispose() {}
}

function update(view: FakeView, props: ViewProps, prev?: ViewProps) {
  applyProps(view, props, prev, viewPropsSetters)
}

test('maps aria props to native fields and clears them when removed', () => {
  const view = new FakeView()

  const first: ViewProps = {
    accessible: true,
    role: 'switch',
    'aria-disabled': true,
    'aria-selected': true,
    'aria-checked': 'mixed',
    'aria-expanded': false,
    'aria-busy': true,
  }
  update(view, first)

  expect(view.accessible).toBe(true)
  expect(view.role).toBe('switch')
  expect(view.ariaDisabled).toBe(true)
  expect(view.ariaSelected).toBe(true)
  expect(view.ariaChecked).toBe('mixed')
  expect(view.ariaExpanded).toBe(false)
  expect(view.ariaBusy).toBe(true)

  const second: ViewProps = {
    accessible: false,
    role: 'none',
    'aria-disabled': undefined,
    'aria-selected': undefined,
    'aria-checked': false,
    'aria-expanded': undefined,
    'aria-busy': undefined,
  }
  update(view, second, first)

  expect(view.accessible).toBe(false)
  expect(view.role).toBeUndefined()
  expect(view.ariaDisabled).toBe(false)
  expect(view.ariaSelected).toBe(false)
  expect(view.ariaChecked).toBe('unchecked')
  expect(view.ariaExpanded).toBeUndefined()
  expect(view.ariaBusy).toBe(false)
})

test('maps boolean aria-checked values to checked and unchecked', () => {
  const view = new FakeView()

  const checked: ViewProps = { 'aria-checked': true }
  update(view, checked)
  expect(view.ariaChecked).toBe('checked')

  const unchecked: ViewProps = { 'aria-checked': false }
  update(view, unchecked, checked)
  expect(view.ariaChecked).toBe('unchecked')

  const cleared: ViewProps = { 'aria-checked': undefined }
  update(view, cleared, unchecked)
  expect(view.ariaChecked).toBeUndefined()
})

test('presentation role also clears the native role', () => {
  const view = new FakeView()
  const first: ViewProps = { role: 'button' }
  update(view, first)
  expect(view.role).toBe('button')

  const second: ViewProps = { role: 'presentation' }
  update(view, second, first)
  expect(view.role).toBeUndefined()
})
