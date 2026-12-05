import { beforeEach, expect, mock, test } from 'bun:test'
import React from 'react'
import type { HybridObject } from 'nitro-core'
import type { Frame } from '../src/specs/Frame'
import type { GestureRecognizer } from '../src/specs/Gestures/GestureRecognizer.nitro'
import { renderRoot } from '../src/renderRoot'

class FakeScrollView {
  showsVerticalScrollIndicator = true
  showsHorizontalScrollIndicator = true
  contentInsetAdjustmentBehavior = 'automatic'
  alwaysBounceVertical = false
  alwaysBounceHorizontal = false
  isNestedScrollingEnabled = undefined as boolean | undefined
  clipsToBounds = false
  layoutNodePtr = 1
  safeAreaInsets = { top: 0, right: 0, bottom: 0, left: 0 }
  opacity = 1
  cornerRadius = 0
  cornerCurve = 'circular' as const
  maskedCorners = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'] as const
  isUserInteractionEnabled = true
  children: unknown[] = []
  appendChild(child: unknown) { this.children.push(child) }
  insertBefore(child: unknown, beforeChild: unknown) {
    const index = this.children.indexOf(beforeChild)
    this.children.splice(index < 0 ? this.children.length : index, 0, child)
  }
  removeChild(child: unknown) {
    this.children = this.children.filter(value => value !== child)
  }
  setBackgroundColor() {}
  setBorderColor() {}
  setTranslation() {}
  setScale() {}
  setRotation() {}
  setHidden() {}
  setGestureRecognizers(_recognizers?: GestureRecognizer[]) {}
  getFrame(): Frame { return { x: 0, y: 0, width: 100, height: 100 } }
  getFrameInWindow(): Frame { return { x: 0, y: 0, width: 100, height: 100 } }
  setFrame(_frame: Frame) {}
  afterUpdate() {}
  animate(): never { throw new Error('not used') }
  animateSpring(): never { throw new Error('not used') }
  equals(other: HybridObject) { return other === this }
  dispose() {}
}

class FakeScrollViewContent {
  clipsToBounds = false
  layoutNodePtr = 2
  safeAreaInsets = { top: 0, right: 0, bottom: 0, left: 0 }
  opacity = 1
  cornerRadius = 0
  cornerCurve = 'circular' as const
  maskedCorners = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'] as const
  isUserInteractionEnabled = true
  children: unknown[] = []
  appendChild(child: unknown) { this.children.push(child) }
  insertBefore(child: unknown, beforeChild: unknown) {
    const index = this.children.indexOf(beforeChild)
    this.children.splice(index < 0 ? this.children.length : index, 0, child)
  }
  removeChild(child: unknown) {
    this.children = this.children.filter(value => value !== child)
  }
  setBackgroundColor() {}
  setBorderColor() {}
  setTranslation() {}
  setScale() {}
  setRotation() {}
  setHidden() {}
  setGestureRecognizers(_recognizers?: GestureRecognizer[]) {}
  getFrame(): Frame { return { x: 0, y: 0, width: 100, height: 100 } }
  getFrameInWindow(): Frame { return { x: 0, y: 0, width: 100, height: 100 } }
  setFrame(_frame: Frame) {}
  afterUpdate() {}
  animate(): never { throw new Error('not used') }
  animateSpring(): never { throw new Error('not used') }
  equals(other: HybridObject) { return other === this }
  dispose() {}
}

const fakeLayout = {
  NLNullNode() { return 0 },
  NLNodeFromHandle(pointer: number) { return pointer },
  NLChildCount() { return 0 },
  NLFirstChild() { return 0 },
  NLAppendChild() {},
  NLInsertBefore() {},
  NLRemoveChild() {},
  NLParentNode() { return 0 },
  NLNextSibling() { return 0 },
  NLPreviousSibling() { return 0 },
  NLSetMeasureFunc() {},
  NLSetDirtiedFunc() {},
  NLSetNodeType() {},
  NLIsDirty() { return false },
  NLMarkDirty() {},
  NLHasNewLayout() { return false },
  NLMarkLayoutSeen() {},
  NLCalculateLayout() {},
  NLGetLeft() { return 0 },
  NLGetTop() { return 0 },
  NLGetWidth() { return 100 },
  NLGetHeight() { return 100 },
  NLGetDirection() { return 0 },
  NLSetContext() {},
  NLGetContext() { return 0 },
  NLNodeNew() { return 1 },
  NLNodeFree() {},
  NLNodeFreeRecursive() {},
  NLNodeCopyStyle() {},
  NLNodeStyleSetDisplay() {},
  NLNodeStyleSetPositionType() {},
  NLNodeStyleSetDirection() {},
  NLNodeStyleSetFlexDirection() {},
  NLNodeStyleSetJustifyContent() {},
  NLNodeStyleSetAlignContent() {},
  NLNodeStyleSetAlignItems() {},
  NLNodeStyleSetAlignSelf() {},
  NLNodeStyleSetFlexWrap() {},
  NLNodeStyleSetOverflow() {},
  NLNodeStyleSetAspectRatio() {},
  NLNodeStyleSetFlex() {},
  NLNodeStyleSetFlexGrow() {},
  NLNodeStyleSetFlexShrink() {},
  NLNodeStyleSetFlexBasis() {},
  NLNodeStyleSetPosition() {},
  NLNodeStyleSetMargin() {},
  NLNodeStyleSetPadding() {},
  NLNodeStyleSetBorder() {},
  NLNodeStyleSetGap() {},
  NLNodeStyleSetWidth() {},
  NLNodeStyleSetHeight() {},
  NLNodeStyleSetMinWidth() {},
  NLNodeStyleSetMinHeight() {},
  NLNodeStyleSetMaxWidth() {},
  NLNodeStyleSetMaxHeight() {},
}

beforeEach(() => {
  mock.module('../src/hybrids', () => ({
    ScrollView: FakeScrollView,
    ScrollViewContent: FakeScrollViewContent,
  }))
  mock.module('../src/layout', () => fakeLayout)
})

test('alwaysBounce props forward true and reset to false when removed', async () => {
  const { ScrollView } = await import('../src/components/ScrollView')
  const { ScrollViewContent } = await import('../src/components/ScrollViewContent')

  const root = renderRoot(
    <ScrollView alwaysBounceVertical alwaysBounceHorizontal>
      <ScrollViewContent />
    </ScrollView>,
  )

  const native = root.hostView as unknown as FakeScrollView
  expect(native.alwaysBounceVertical).toBe(true)
  expect(native.alwaysBounceHorizontal).toBe(true)

  root.render(
    <ScrollView>
      <ScrollViewContent />
    </ScrollView>,
  )

  expect(native.alwaysBounceVertical).toBe(false)
  expect(native.alwaysBounceHorizontal).toBe(false)
  root.dispose()
})
