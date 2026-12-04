import { beforeEach, expect, mock, test } from 'bun:test'
import React from 'react'
import type { HybridObject } from 'nitro-core'
import type { View as NativeView, CornerCurve, AccessibilityRole, AccessibilityCheckedState } from '../src/specs/View.nitro'
import type { Corner } from '../src/specs/Corner'
import type { Frame } from '../src/specs/Frame'
import type { GestureRecognizer } from '../src/specs/Gestures/GestureRecognizer.nitro'

let root: FakeView | undefined
let latest: FakeView | undefined

class FakeView implements NativeView {
  readonly layoutNodePtr = 1
  clipsToBounds = false
  frame: Frame = { x: 0, y: 0, width: 320, height: 60 }
  text?: string
  backgroundColor?: number
  borderWidth?: number
  borderColor?: number
  opacity = 1
  cornerRadius = 0
  cornerCurve: CornerCurve = 'circular'
  maskedCorners: Corner[] = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight']
  safeAreaInsets = { top: 0, right: 0, bottom: 0, left: 0 }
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
  ariaValueMin?: number
  ariaValueMax?: number
  ariaValueNow?: number
  ariaValueText?: string

  appendChild(value: NativeView) { latest = value as FakeView }
  insertBefore(value: NativeView) { latest = value as FakeView }
  removeChild() {}
  getFrame() { return this.frame }
  getFrameInWindow() { return this.frame }
  setFrame(value: Frame) { this.frame = value }
  setHidden(_hidden: boolean) {}
  setBackgroundColor(value?: number) { this.backgroundColor = value }
  setBorderColor(value?: number) { this.borderColor = value }
  setTranslation() {}
  setScale() {}
  setRotation() {}
  setGestureRecognizers(_recognizers?: GestureRecognizer[]) {}
  afterUpdate() {}
  animate(): never { throw new Error('unused') }
  animateSpring(): never { throw new Error('unused') }
  equals(other: HybridObject) { return other === this }
  dispose() {}
}

beforeEach(() => {
  root = new FakeView()
  latest = undefined
})

mock.module('../src/native/NativeRenderer', () => ({
  createRendererRoot() {
    return root!
  },
  createNativeView(name: string) {
    if (name !== 'text' && name !== 'view') throw new Error(`unexpected view ${name}`)
    return new FakeView()
  },
  createNativeListView() {
    throw new Error('unused')
  },
}))

test('aria value props update and clear on rerender', async () => {
  const { render } = await import('../src/render')
  const { Text } = await import('../src')

  const renderer = render(
    <Text
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={33}
      aria-valuetext="33 percent"
    >
      Value
    </Text>,
  )

  expect(latest).toBeDefined()
  expect(latest?.ariaValueMin).toBe(0)
  expect(latest?.ariaValueMax).toBe(100)
  expect(latest?.ariaValueNow).toBe(33)
  expect(latest?.ariaValueText).toBe('33 percent')

  renderer.render(
    <Text aria-valuenow={7}>
      Value
    </Text>,
  )

  expect(latest?.ariaValueMin).toBeUndefined()
  expect(latest?.ariaValueMax).toBeUndefined()
  expect(latest?.ariaValueNow).toBe(7)
  expect(latest?.ariaValueText).toBeUndefined()

  renderer.render(<Text>Value</Text>)

  expect(latest?.ariaValueMin).toBeUndefined()
  expect(latest?.ariaValueMax).toBeUndefined()
  expect(latest?.ariaValueNow).toBeUndefined()
  expect(latest?.ariaValueText).toBeUndefined()
})
