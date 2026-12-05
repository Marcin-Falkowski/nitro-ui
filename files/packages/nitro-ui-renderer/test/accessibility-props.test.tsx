import { expect, test } from 'bun:test'
import type { HybridObject } from 'nitro-core'
import type { View as NativeView, AccessibilityRole, AccessibilityCheckedState, CornerCurve } from '../src/specs/View.nitro'
import type { Corner } from '../src/specs/Corner'
import type { Frame } from '../src/specs/Frame'
import type { GestureRecognizer } from '../src/specs/Gestures/GestureRecognizer.nitro'

Object.assign(globalThis as Record<string, unknown>, {
  nitroLayout: {
    NLRow: 1,
    NLColumn: 2,
    NLRowReverse: 3,
    NLColumnReverse: 4,
    NLLTR: 5,
    NLRTL: 6,
    NLInherit: 7,
    NLJustifyStart: 8,
    NLCenter: 9,
    NLJustifyEnd: 10,
    NLSpaceBetween: 11,
    NLSpaceAround: 12,
    NLSpaceEvenly: 13,
    NLAlignAuto: 14,
    NLAlignStart: 15,
    NLAlignStretch: 16,
    NLAlignEnd: 17,
    NLAlignBaseline: 18,
    NLPositionRelative: 19,
    NLPositionAbsolute: 20,
    NLWrapNoWrap: 21,
    NLWrap: 22,
    NLWrapReverse: 23,
    NLOverflowVisible: 24,
    NLOverflowHidden: 25,
    NLOverflowScroll: 26,
    NLDisplayFlex: 27,
    NLDisplayNone: 28,
    NLAuto: -1,
    NLUndefined: Number.NaN,
    NLNodeStyleSetDirection() {},
    NLNodeStyleSetFlexDirection() {},
    NLNodeStyleSetJustifyContent() {},
    NLNodeStyleSetAlignContent() {},
    NLNodeStyleSetAlignItems() {},
    NLNodeStyleSetAlignSelf() {},
    NLNodeStyleSetPositionType() {},
    NLNodeStyleSetFlexWrap() {},
    NLNodeStyleSetOverflow() {},
    NLNodeStyleSetDisplay() {},
    NLNodeStyleSetFlex() {},
    NLNodeStyleSetFlexGrow() {},
    NLNodeStyleSetFlexShrink() {},
    NLNodeStyleSetFlexBasis() {},
    NLNodeStyleSetFlexBasisPercent() {},
    NLNodeStyleSetFlexBasisAuto() {},
    NLNodeStyleSetPosition() {},
    NLNodeStyleSetPositionPercent() {},
    NLNodeStyleSetPositionAuto() {},
    NLNodeStyleSetMargin() {},
    NLNodeStyleSetMarginPercent() {},
    NLNodeStyleSetMarginAuto() {},
    NLNodeStyleSetPadding() {},
    NLNodeStyleSetPaddingPercent() {},
    NLNodeStyleSetWidth() {},
    NLNodeStyleSetWidthPercent() {},
    NLNodeStyleSetWidthAuto() {},
    NLNodeStyleSetHeight() {},
    NLNodeStyleSetHeightPercent() {},
    NLNodeStyleSetHeightAuto() {},
    NLNodeStyleSetMinWidth() {},
    NLNodeStyleSetMinWidthPercent() {},
    NLNodeStyleSetMinHeight() {},
    NLNodeStyleSetMinHeightPercent() {},
    NLNodeStyleSetMaxWidth() {},
    NLNodeStyleSetMaxWidthPercent() {},
    NLNodeStyleSetMaxHeight() {},
    NLNodeStyleSetMaxHeightPercent() {},
    NLNodeStyleSetAspectRatio() {},
  },
})

const { viewPropsSetters } = await import('../src/ViewPropSetters')
type ViewProps = import('../src/ViewPropSetters').ViewProps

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

function applyProp<K extends keyof ViewProps>(view: FakeView, key: K, value: ViewProps[K], previousValue?: ViewProps[K]) {
  const setter = viewPropsSetters[key]
  if (setter) setter(view, value, previousValue)
}

test('maps aria props to native fields and clears them when removed', () => {
  const view = new FakeView()

  applyProp(view, 'accessible', true)
  applyProp(view, 'role', 'switch')
  applyProp(view, 'aria-disabled', true)
  applyProp(view, 'aria-selected', true)
  applyProp(view, 'aria-checked', 'mixed')
  applyProp(view, 'aria-expanded', false)
  applyProp(view, 'aria-busy', true)

  expect(view.accessible).toBe(true)
  expect(view.role).toBe('switch')
  expect(view.ariaDisabled).toBe(true)
  expect(view.ariaSelected).toBe(true)
  expect(view.ariaChecked).toBe('mixed')
  expect(view.ariaExpanded).toBe(false)
  expect(view.ariaBusy).toBe(true)

  applyProp(view, 'accessible', false, true)
  applyProp(view, 'role', 'none', 'switch')
  applyProp(view, 'aria-disabled', undefined, true)
  applyProp(view, 'aria-selected', undefined, true)
  applyProp(view, 'aria-checked', false, 'mixed')
  applyProp(view, 'aria-expanded', undefined, false)
  applyProp(view, 'aria-busy', undefined, true)

  expect(view.accessible).toBe(false)
  expect(view.role).toBeUndefined()
  expect(view.ariaDisabled).toBe(false)
  expect(view.ariaSelected).toBe(false)
  expect(view.ariaChecked).toBe('unchecked')
  expect(view.ariaExpanded).toBeUndefined()
  expect(view.ariaBusy).toBe(false)
})

test('maps boolean aria-checked values to checked and unchecked, then clears', () => {
  const view = new FakeView()

  applyProp(view, 'aria-checked', true)
  expect(view.ariaChecked).toBe('checked')

  applyProp(view, 'aria-checked', false, true)
  expect(view.ariaChecked).toBe('unchecked')

  applyProp(view, 'aria-checked', undefined, false)
  expect(view.ariaChecked).toBeUndefined()
})

test('presentation role also clears the native role', () => {
  const view = new FakeView()
  applyProp(view, 'role', 'button')
  expect(view.role).toBe('button')

  applyProp(view, 'role', 'presentation', 'button')
  expect(view.role).toBeUndefined()
})
