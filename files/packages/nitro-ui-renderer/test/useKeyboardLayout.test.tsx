import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test'
import React, { useLayoutEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { act } from 'react-dom/test-utils'

const applyLayoutPropsMock = mock(() => {})
mock.module('../src/LayoutPropSetters', () => ({
  applyLayoutProps: applyLayoutPropsMock,
}))

const { RendererContext } = await import('../src/contexts/RendererContext')
const { RootContext } = await import('../src/contexts/RootContext')
const { useKeyboardLayout } = await import('../src/hooks/useKeyboardLayout')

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
    requestLayout: mock(() => {}),
    createPortal: mock(() => undefined),
    flushSync: mock((fn?: () => void) => fn?.()),
    requestPortalLayout: mock(() => {}),
  }
}

describe('useKeyboardLayout', () => {
  let host: HTMLDivElement

  beforeEach(() => {
    host = document.createElement('div')
    document.body.appendChild(host)
  })

  afterEach(() => {
    host.remove()
    document.body.innerHTML = ''
    applyLayoutPropsMock.mockClear()
  })

  it('applies intermediate frames imperatively without re-rendering', () => {
    const controller = createController(0)
    const renderer = createRenderer()
    const target = { tag: 'view' }
    const layouts: Array<{ height: number, targetHeight: number }> = []
    let renders = 0
    let root: ReturnType<typeof createRoot>

    function Probe() {
      renders += 1
      const hook = useKeyboardLayout((keyboard) => {
        layouts.push({ height: keyboard.height, targetHeight: keyboard.targetHeight })
        return { bottom: keyboard.height }
      })
      useLayoutEffect(() => {
        ;(hook.ref as React.MutableRefObject<unknown>).current = target
      })
      return null
    }

    act(() => {
      root = createRoot(host)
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
      root.unmount()
    })
  })

  it('also re-renders when the keyboard settles', () => {
    const controller = createController(0)
    const renderer = createRenderer()
    const target = { tag: 'view' }
    const layouts: Array<{ height: number, targetHeight: number }> = []
    let renders = 0
    let root: ReturnType<typeof createRoot>

    function Probe() {
      renders += 1
      const hook = useKeyboardLayout((keyboard) => {
        layouts.push({ height: keyboard.height, targetHeight: keyboard.targetHeight })
        return { bottom: keyboard.height }
      })
      useLayoutEffect(() => {
        ;(hook.ref as React.MutableRefObject<unknown>).current = target
      })
      return null
    }

    act(() => {
      root = createRoot(host)
      root.render(
        <RendererContext.Provider value={renderer as never}>
          <RootContext.Provider value={controller as never}>
            <Probe />
          </RootContext.Provider>
        </RendererContext.Provider>,
      )
    })

    act(() => {
      controller.emit(12, 40)
      controller.emit(40, 40)
    })

    expect(renders).toBe(2)
    expect(layouts).toEqual([
      { height: 0, targetHeight: 0 },
      { height: 40, targetHeight: 40 },
    ])
    expect(applyLayoutPropsMock).toHaveBeenCalledTimes(2)
    expect(applyLayoutPropsMock.mock.calls[0]?.[1]).toEqual({ bottom: 12 })
    expect(applyLayoutPropsMock.mock.calls[1]?.[1]).toEqual({ bottom: 40 })
    expect(applyLayoutPropsMock.mock.calls[1]?.[2]).toEqual({ bottom: 12 })
    expect(renderer.flushLayout).toHaveBeenCalledTimes(2)

    act(() => {
      root.unmount()
    })
  })
})
