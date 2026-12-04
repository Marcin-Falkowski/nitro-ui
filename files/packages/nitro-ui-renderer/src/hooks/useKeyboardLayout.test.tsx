import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test'
import React, { createRef } from 'react'
import { act, create } from 'react-test-renderer'
import { useKeyboardLayout } from './useKeyboardLayout'
import { RootContext } from '../contexts/RootContext'
import { RendererContext } from '../contexts/RendererContext'

const applyLayoutPropsMock = mock(() => {})

mock.module('../LayoutPropSetters', () => ({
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
  const resultRef = createRef<{ ref: React.RefObject<any | null>; layout: any }>()

  function Probe() {
    const value = useKeyboardLayout(layout)
    React.useImperativeHandle(resultRef, () => value, [value])
    return null
  }

  const root = create(
    <RendererContext.Provider value={renderer as any}>
      <RootContext.Provider value={controller as any}>
        <Probe />
      </RootContext.Provider>
    </RendererContext.Provider>,
  )

  return { root, resultRef }
}

describe('useKeyboardLayout', () => {
  beforeEach(() => {
    applyLayoutPropsMock.mockClear()
  })

  afterEach(() => {
    mock.restore()
  })

  it('imperatively applies layout and flushes during intermediate keyboard frames', () => {
    const controller = makeController(0)
    const flushLayout = mock(() => {})
    const layout = mock((keyboard: { height: number; targetHeight: number }) => ({ paddingBottom: keyboard.height, flex: 1 }))
    const { resultRef } = renderHookTree(controller, { flushLayout }, layout)

    const viewRef = resultRef.current!.ref
    ;(viewRef as any).current = { native: 'view' }

    act(() => {
      controller.emit(40, 100)
    })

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
  })

  it('updates React state only when the keyboard reaches its target height', () => {
    const controller = makeController(5)
    const flushLayout = mock(() => {})
    const layout = mock((keyboard: { height: number; targetHeight: number }) => ({ bottom: keyboard.height }))
    const { resultRef } = renderHookTree(controller, { flushLayout }, layout)

    ;(resultRef.current!.ref as any).current = { native: 'view' }

    act(() => {
      controller.emit(25, 80)
    })
    expect(layout.mock.calls.map(([arg]) => arg)).toEqual([
      { height: 5, targetHeight: 5 },
      { height: 25, targetHeight: 80 },
    ])

    act(() => {
      controller.emit(80, 80)
    })

    expect(layout.mock.calls.map(([arg]) => arg)).toEqual([
      { height: 5, targetHeight: 5 },
      { height: 25, targetHeight: 80 },
      { height: 80, targetHeight: 80 },
      { height: 80, targetHeight: 80 },
    ])
    expect(flushLayout).toHaveBeenCalledTimes(2)
  })

  it('does not flush without both a view ref and renderer', () => {
    const controller = makeController(0)
    const layout = mock((keyboard: { height: number; targetHeight: number }) => ({ height: keyboard.height }))
    renderHookTree(controller, undefined, layout)

    act(() => {
      controller.emit(10, 20)
      controller.emit(20, 20)
    })

    expect(applyLayoutPropsMock).not.toHaveBeenCalled()
    expect(layout.mock.calls.map(([arg]) => arg)).toEqual([
      { height: 0, targetHeight: 0 },
      { height: 20, targetHeight: 20 },
    ])
  })
})
