import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test'
import React from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { useKeyboardLayout } from '../src/hooks/useKeyboardLayout'
import { RootContext } from '../src/contexts/RootContext'
import { RendererContext } from '../src/contexts/RendererContext'

const applyLayoutPropsMock = mock(() => {})
mock.module('../src/LayoutPropSetters', () => ({
  applyLayoutProps: applyLayoutPropsMock,
}))

type HeightListener = (height: number, targetHeight: number) => void

function makeController(initialHeight = 0) {
  let listener: HeightListener | undefined
  return {
    get keyboardHeight() {
      return initialHeight
    },
    addOnKeyboardHeightChangedListener(callback: HeightListener) {
      listener = callback
      return {
        remove() {
          if (listener === callback) listener = undefined
        },
      }
    },
    emit(height: number, targetHeight: number) {
      listener?.(height, targetHeight)
    },
  }
}

function renderHookTree(
  controller: ReturnType<typeof makeController>,
  renderer: { flushLayout: () => void } | undefined,
  layout: (keyboard: { height: number; targetHeight: number }) => any,
) {
  const result: { current?: ReturnType<typeof useKeyboardLayout> } = {}

  function Probe() {
    result.current = useKeyboardLayout(layout)
    return null
  }

  const host = document.createElement('div')
  const root = createRoot(host)
  flushSync(() => {
    root.render(
      <RendererContext.Provider value={renderer as any}>
        <RootContext.Provider value={controller as any}>
          <Probe />
        </RootContext.Provider>
      </RendererContext.Provider>,
    )
  })

  return {
    result,
    unmount() {
      flushSync(() => {
        root.unmount()
      })
    },
  }
}

describe('useKeyboardLayout', () => {
  beforeEach(() => {
    applyLayoutPropsMock.mockClear()
  })

  afterEach(() => {
    mock.restore()
    document.body.innerHTML = ''
  })

  it('imperatively applies layout and flushes during intermediate keyboard frames', () => {
    const controller = makeController(0)
    const flushLayout = mock(() => {})
    const layout = mock((keyboard: { height: number; targetHeight: number }) => ({ paddingBottom: keyboard.height, flex: 1 }))
    const tree = renderHookTree(controller, { flushLayout }, layout)

    ;(tree.result.current!.ref as any).current = { native: 'view' }
    controller.emit(40, 100)

    expect(layout.mock.calls.map(([arg]) => arg)).toEqual([
      { height: 0, targetHeight: 0 },
      { height: 40, targetHeight: 100 },
    ])
    expect(applyLayoutPropsMock).toHaveBeenCalledTimes(1)
    expect(applyLayoutPropsMock).toHaveBeenCalledWith(
      { native: 'view' },
      { paddingBottom: 40, flex: 1 },
      { paddingBottom: 0, flex: 1 },
    )
    expect(flushLayout).toHaveBeenCalledTimes(1)

    tree.unmount()
  })

  it('updates React state only when the keyboard reaches its target height', () => {
    const controller = makeController(5)
    const flushLayout = mock(() => {})
    const layout = mock((keyboard: { height: number; targetHeight: number }) => ({ bottom: keyboard.height }))
    const tree = renderHookTree(controller, { flushLayout }, layout)

    ;(tree.result.current!.ref as any).current = { native: 'view' }
    controller.emit(25, 80)
    expect(layout.mock.calls.map(([arg]) => arg)).toEqual([
      { height: 5, targetHeight: 5 },
      { height: 25, targetHeight: 80 },
    ])

    flushSync(() => {
      controller.emit(80, 80)
    })

    expect(layout.mock.calls.map(([arg]) => arg)).toEqual([
      { height: 5, targetHeight: 5 },
      { height: 25, targetHeight: 80 },
      { height: 80, targetHeight: 80 },
      { height: 80, targetHeight: 80 },
    ])
    expect(flushLayout).toHaveBeenCalledTimes(2)

    tree.unmount()
  })

  it('does not flush without both a view ref and renderer', () => {
    const controller = makeController(0)
    const layout = mock((keyboard: { height: number; targetHeight: number }) => ({ height: keyboard.height }))
    const tree = renderHookTree(controller, undefined, layout)

    controller.emit(10, 20)
    flushSync(() => {
      controller.emit(20, 20)
    })

    expect(applyLayoutPropsMock).not.toHaveBeenCalled()
    expect(layout.mock.calls.map(([arg]) => arg)).toEqual([
      { height: 0, targetHeight: 0 },
      { height: 20, targetHeight: 20 },
    ])

    tree.unmount()
  })
})
