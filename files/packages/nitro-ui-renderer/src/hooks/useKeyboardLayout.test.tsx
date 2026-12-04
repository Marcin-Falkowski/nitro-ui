import { afterEach, describe, expect, it, mock } from 'bun:test'
import React, { useContext, useRef } from 'react'
import { RendererContext } from '../contexts/RendererContext'
import { RootContext } from '../contexts/RootContext'
import { useKeyboardLayout } from './useKeyboardLayout'

const applyLayoutPropsMock = mock(() => {})
mock.module('../LayoutPropSetters', () => ({
  applyLayoutProps: applyLayoutPropsMock,
}))

type Listener = (height: number, targetHeight: number) => void

function createController(initialHeight = 0) {
  let listener: Listener | undefined
  return {
    keyboardHeight: initialHeight,
    emit(height: number, targetHeight: number) {
      listener?.(height, targetHeight)
    },
    addOnKeyboardHeightChangedListener(fn: Listener) {
      listener = fn
      return {
        remove() {
          if (listener === fn) listener = undefined
        },
      }
    },
  }
}

function createRenderer() {
  return {
    flushLayout: mock(() => {}),
    addLayoutListener: mock(() => () => {}),
  }
}

describe('useKeyboardLayout', () => {
  afterEach(() => {
    applyLayoutPropsMock.mockClear()
  })

  it('imperatively applies layout on intermediate keyboard frames and re-renders only when settled', () => {
    const controller = createController(0)
    const renderer = createRenderer()
    const target = { tag: 'view' }
    const layouts: Array<{ height: number, targetHeight: number }> = []
    let renders = 0

    function Probe() {
      renders += 1
      const hook = useKeyboardLayout((keyboard) => {
        layouts.push({ height: keyboard.height, targetHeight: keyboard.targetHeight })
        return { bottom: keyboard.height }
      })
      ;(hook.ref as React.MutableRefObject<unknown>).current = target
      return null
    }

    const TestRenderer = React as typeof React & { act?: (fn: () => void) => void }
    const act = TestRenderer.act
    if (act == null) throw new Error('React.act is unavailable in this test environment')

    let root: ReturnType<typeof import('react-dom/client').createRoot>
    const host = document.createElement('div')

    act(() => {
      root = require('react-dom/client').createRoot(host)
      root.render(
        <RendererContext.Provider value={renderer as never}>
          <RootContext.Provider value={controller as never}>
            <Probe />
          </RootContext.Provider>
        </RendererContext.Provider>,
      )
    })

    expect(renders).toBe(1)
    expect(layouts).toEqual([{ height: 0, targetHeight: 0 }])

    act(() => {
      controller.emit(12, 40)
    })

    expect(applyLayoutPropsMock).toHaveBeenCalledTimes(1)
    expect(applyLayoutPropsMock.mock.calls[0]?.[0]).toBe(target)
    expect(applyLayoutPropsMock.mock.calls[0]?.[1]).toEqual({ bottom: 12 })
    expect(applyLayoutPropsMock.mock.calls[0]?.[2]).toEqual({ bottom: 0 })
    expect(renderer.flushLayout).toHaveBeenCalledTimes(1)
    expect(renders).toBe(1)

    act(() => {
      controller.emit(40, 40)
    })

    expect(applyLayoutPropsMock).toHaveBeenCalledTimes(2)
    expect(applyLayoutPropsMock.mock.calls[1]?.[1]).toEqual({ bottom: 40 })
    expect(applyLayoutPropsMock.mock.calls[1]?.[2]).toEqual({ bottom: 12 })
    expect(renderer.flushLayout).toHaveBeenCalledTimes(2)
    expect(renders).toBe(2)
    expect(layouts).toEqual([
      { height: 0, targetHeight: 0 },
      { height: 40, targetHeight: 40 },
    ])

    act(() => {
      root.unmount()
    })
  })

  it('does not flush when no target view is attached, but still settles React state', () => {
    const controller = createController(5)
    const renderer = createRenderer()
    const layouts: Array<{ height: number, targetHeight: number }> = []
    let renders = 0

    function Probe() {
      renders += 1
      useKeyboardLayout((keyboard) => {
        layouts.push({ height: keyboard.height, targetHeight: keyboard.targetHeight })
        return { bottom: keyboard.height }
      })
      return null
    }

    const TestRenderer = React as typeof React & { act?: (fn: () => void) => void }
    const act = TestRenderer.act
    if (act == null) throw new Error('React.act is unavailable in this test environment')

    let root: ReturnType<typeof import('react-dom/client').createRoot>
    const host = document.createElement('div')

    act(() => {
      root = require('react-dom/client').createRoot(host)
      root.render(
        <RendererContext.Provider value={renderer as never}>
          <RootContext.Provider value={controller as never}>
            <Probe />
          </RootContext.Provider>
        </RendererContext.Provider>,
      )
    })

    act(() => {
      controller.emit(18, 18)
    })

    expect(applyLayoutPropsMock).not.toHaveBeenCalled()
    expect(renderer.flushLayout).not.toHaveBeenCalled()
    expect(renders).toBe(2)
    expect(layouts).toEqual([
      { height: 5, targetHeight: 5 },
      { height: 18, targetHeight: 18 },
    ])

    act(() => {
      root.unmount()
    })
  })
})
