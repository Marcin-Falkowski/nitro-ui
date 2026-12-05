import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import React from 'react'
import { createNitroRenderer } from '../src/NitroRendererHostConfig'
import { registerView } from '../src/ViewRegistry'
import { Text } from '../src/components/Text'

class FakeView {
  children: FakeView[] = []
  frame = { x: 0, y: 0, width: 320, height: 60 }
  layoutNodePtr = 1
  isUserInteractionEnabled = true
  appendChild(child: FakeView) { this.children.push(child) }
  insertBefore(child: FakeView, before: FakeView) {
    const index = this.children.indexOf(before)
    if (index >= 0) this.children.splice(index, 0, child)
    else this.children.push(child)
  }
  removeChild(child: FakeView) { this.children = this.children.filter(x => x !== child) }
  getFrame() { return this.frame }
  getFrameInWindow() { return this.frame }
  setFrame(value: typeof this.frame) { this.frame = value }
  setHidden(_hidden: boolean) {}
  setBackgroundColor(_value?: number) {}
  setBorderColor(_value?: number) {}
  setTranslation(_x: number, _y: number, _z: number) {}
  setScale(_x: number, _y: number, _z: number) {}
  setRotation(_degrees: number) {}
  setGestureRecognizers(_recognizers?: unknown[]) {}
  afterUpdate() {}
  animate(): never { throw new Error('unused') }
  animateSpring(): never { throw new Error('unused') }
  equals(other: unknown) { return other === this }
  dispose() {}
}

class FakeLabel extends FakeView {
  text?: string
  color = 0x000000ff
  fontSize = 17
  fontWeight = 'regular'
  font?: unknown
  textAlign?: unknown
  lineHeight?: number
  numberOfLines = 0
  ellipsizeMode = 'tail'
  iosRenderer = 'label'
}

const Root = registerView('View', () => new FakeView(), {})

const originalPlatform = process.env.NITRO_TEST_PLATFORM
beforeEach(() => {
  process.env.NITRO_TEST_PLATFORM = 'ios'
  // Ensure Text uses fake native label in this isolated test file.
  ;(Text as unknown)
})
afterEach(() => {
  process.env.NITRO_TEST_PLATFORM = originalPlatform
  mock.restore()
})

describe('Text renderer hints', () => {
  test('warns once per owner for numberOfLines={1} on default renderer', () => {
    const warn = mock(console, 'warn', () => {})
    function Price() {
      return <Text numberOfLines={1}>9.99</Text>
    }
    const rootView = new FakeView()
    const renderer = createNitroRenderer(rootView as never)
    renderer.render(<Root><Price /><Price /></Root>)

    expect(warn.mock.calls.length).toBe(1)
    expect(String(warn.mock.calls[0]?.[0])).toContain('A Text in Price')
    expect(String(warn.mock.calls[0]?.[0])).toContain('numberOfLines={1}')
    expect(String(warn.mock.calls[0]?.[0])).toContain('iosRenderer="core-text"')
  })

  test('warns when unlimited-lines Text fits on one line', () => {
    const warn = mock(console, 'warn', () => {})
    function Caption() {
      return <Text>Short</Text>
    }
    const rootView = new FakeView()
    const renderer = createNitroRenderer(rootView as never)
    renderer.render(<Root><Caption /></Root>)

    expect(warn.mock.calls.length).toBe(1)
    expect(String(warn.mock.calls[0]?.[0])).toContain('fits on one line')
    expect(String(warn.mock.calls[0]?.[0])).toContain('A Text in Caption')
  })

  test('explicit iosRenderer="label" silences the hint', () => {
    const warn = mock(console, 'warn', () => {})
    function Caption() {
      return <Text numberOfLines={1} iosRenderer="label">Short</Text>
    }
    const rootView = new FakeView()
    const renderer = createNitroRenderer(rootView as never)
    renderer.render(<Root><Caption /></Root>)

    expect(warn).not.toHaveBeenCalled()
  })
})
