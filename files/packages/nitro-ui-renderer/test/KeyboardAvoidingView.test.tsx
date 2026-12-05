import React from 'react'
import { afterEach, describe, expect, it, mock } from 'bun:test'

const rootContextValue = {
  view: {
    getFrameInWindow: () => ({ x: 0, y: 0, width: 300, height: 800 }),
  },
  keyboardHeight: 0,
  addOnKeyboardHeightChangedListener: () => ({ remove() {} }),
} as any

const rendererValue = {
  addLayoutListener: () => () => {},
  flushLayout: () => {},
} as any

const mockUseSafeAreaInsets = mock(() => ({ top: 0, right: 0, bottom: 20, left: 0 }))
const mockUseKeyboardLayout = mock((layout: (keyboard: { height: number, targetHeight: number }) => any) => ({
  ref: { current: null },
  layout: layout({ height: 0, targetHeight: 0 }),
}))

mock.module('../src/hooks/useSafeAreaInsets', () => ({
  useSafeAreaInsets: mockUseSafeAreaInsets,
}))

mock.module('../src/hooks/useKeyboardLayout', () => ({
  useKeyboardLayout: mockUseKeyboardLayout,
}))

const viewCalls: any[] = []
const View = React.forwardRef(function View(props: any, ref: any) {
  viewCalls.push(props)
  if (ref != null) {
    ref.current = {
      getFrame: () => ({ x: 0, y: 0, width: 300, height: 100 }),
      getFrameInWindow: () => ({ x: 0, y: 650, width: 300, height: 100 }),
    }
  }
  return React.createElement('view', props, props.children)
})

mock.module('../src/components/View', () => ({ View }))

import { KeyboardAvoidingView } from '../src/components/KeyboardAvoidingView'
import { RootContext } from '../src/contexts/RootContext'
import { RendererContext } from '../src/contexts/RendererContext'
import TestRenderer from 'react-test-renderer'

afterEach(() => {
  viewCalls.length = 0
  mockUseKeyboardLayout.mockClear()
  mockUseSafeAreaInsets.mockClear()
})

describe('KeyboardAvoidingView', () => {
  it('defaults outer container to flex: 1 and applies safe-area bottom when keyboard is below the container', () => {
    TestRenderer.act(() => {
      TestRenderer.create(
        <RootContext.Provider value={rootContextValue}>
          <RendererContext.Provider value={rendererValue}>
            <KeyboardAvoidingView contentLayout={{ paddingTop: 5 }} />
          </RendererContext.Provider>
        </RootContext.Provider>,
      )
    })

    expect(viewCalls[0].layout).toEqual({ flex: 1 })
    expect(mockUseKeyboardLayout).toHaveBeenCalledTimes(1)
    const layoutFn = mockUseKeyboardLayout.mock.calls[0]![0]
    expect(layoutFn({ height: 0, targetHeight: 0 })).toEqual({
      paddingTop: 5,
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 20,
      left: 0,
    })
  })

  it('subtracts container bottom gap from keyboard height and clamps to container height', () => {
    TestRenderer.act(() => {
      TestRenderer.create(
        <RootContext.Provider value={rootContextValue}>
          <RendererContext.Provider value={rendererValue}>
            <KeyboardAvoidingView contentLayout={{ paddingBottom: 12 }} />
          </RendererContext.Provider>
        </RootContext.Provider>,
      )
    })

    const layoutFn = mockUseKeyboardLayout.mock.calls[0]![0]
    expect(layoutFn({ height: 180, targetHeight: 180 }).bottom).toBe(30)
    expect(layoutFn({ height: 400, targetHeight: 400 }).bottom).toBe(100)
    expect(layoutFn({ height: 10, targetHeight: 10 }).bottom).toBe(0)
  })
})
