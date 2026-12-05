import { expect, test } from 'bun:test'
import React from 'react'
import { renderRoot } from '../src/renderRoot'
import { ScrollView } from '../src/components/ScrollView'
import { ScrollViewContent } from '../src/components/ScrollViewContent'
import { registerView } from '../src/ViewRegistry'

class FakeScrollView {
  showsVerticalScrollIndicator = true
  showsHorizontalScrollIndicator = true
  contentInsetAdjustmentBehavior = 'automatic'
  alwaysBounceVertical = false
  alwaysBounceHorizontal = false
  isNestedScrollingEnabled = undefined as boolean | undefined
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
  setGestureRecognizers() {}
  getFrame() { return { x: 0, y: 0, width: 100, height: 100 } }
  getFrameInWindow() { return { x: 0, y: 0, width: 100, height: 100 } }
  setFrame() {}
  afterUpdate() {}
  animate(): never { throw new Error('not used') }
  animateSpring(): never { throw new Error('not used') }
  equals(other: unknown) { return other === this }
  dispose() {}
  clipsToBounds = false
  layoutNodePtr = 1
  safeAreaInsets = { top: 0, right: 0, bottom: 0, left: 0 }
  opacity = 1
  cornerRadius = 0
  cornerCurve = 'circular' as const
  maskedCorners = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'] as const
  isUserInteractionEnabled = true
}

class FakeScrollViewContent {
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
  setGestureRecognizers() {}
  getFrame() { return { x: 0, y: 0, width: 100, height: 100 } }
  getFrameInWindow() { return { x: 0, y: 0, width: 100, height: 100 } }
  setFrame() {}
  afterUpdate() {}
  animate(): never { throw new Error('not used') }
  animateSpring(): never { throw new Error('not used') }
  equals(other: unknown) { return other === this }
  dispose() {}
  clipsToBounds = false
  layoutNodePtr = 2
  safeAreaInsets = { top: 0, right: 0, bottom: 0, left: 0 }
  opacity = 1
  cornerRadius = 0
  cornerCurve = 'circular' as const
  maskedCorners = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'] as const
  isUserInteractionEnabled = true
}

const TestScrollView = registerView('TestScrollViewBounceProps', () => new FakeScrollView(), {})
const TestScrollViewContent = registerView('TestScrollViewContentBounceProps', () => new FakeScrollViewContent(), {})

function tree(props: React.ComponentProps<typeof ScrollView>) {
  return (
    <TestScrollView {...props}>
      <TestScrollViewContent />
    </TestScrollView>
  )
}

test('alwaysBounce props forward true and reset to false when removed', () => {
  const root = renderRoot(tree({ alwaysBounceVertical: true, alwaysBounceHorizontal: true }))
  const native = root.hostView as unknown as FakeScrollView
  expect(native.alwaysBounceVertical).toBe(true)
  expect(native.alwaysBounceHorizontal).toBe(true)

  root.render(tree({}))
  expect(native.alwaysBounceVertical).toBe(false)
  expect(native.alwaysBounceHorizontal).toBe(false)

  root.dispose()
})
