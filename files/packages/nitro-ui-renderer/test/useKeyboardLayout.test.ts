import { beforeEach, describe, expect, it, mock } from 'bun:test'

type HeightListener = (height: number, targetHeight: number) => void

const applyLayoutPropsMock = mock(() => {})
mock.module('../src/LayoutPropSetters.ts', () => ({
  applyLayoutProps: applyLayoutPropsMock,
}))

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

describe('useKeyboardLayout internals', () => {
  beforeEach(() => {
    applyLayoutPropsMock.mockClear()
  })

  it('applies imperative layout and flushes for intermediate frames, but only settles React state at rest', async () => {
    const controller = makeController(5)
    const flushLayout = mock(() => {})
    const renderer = { flushLayout }
    const layout = mock((keyboard: { height: number; targetHeight: number }) => ({
      paddingBottom: keyboard.height,
      flex: keyboard.targetHeight > 0 ? 1 : 0,
    }))

    const stateCalls: Array<{ height: number; targetHeight: number }> = []
    const refObject = { current: { native: 'view' } }
    let effectCleanup: undefined | (() => void)

    await mock.module('react', () => ({
      useContext(context: { _currentValue?: unknown }) {
        return context._currentValue
      },
      useRef(initialValue: unknown) {
        return initialValue === null ? refObject : { current: initialValue }
      },
      useState(initializer: unknown) {
        const initial = typeof initializer === 'function' ? (initializer as () => unknown)() : initializer
        return [initial, (next: { height: number; targetHeight: number }) => stateCalls.push(next)]
      },
      useLayoutEffect(callback: () => void | (() => void)) {
        const cleanup = callback()
        if (effectCleanup === undefined && typeof cleanup === 'function') effectCleanup = cleanup
      },
      createContext(defaultValue: unknown) {
        return { _currentValue: defaultValue }
      },
    }))

    const { RendererContext } = await import('../src/contexts/RendererContext.ts')
    const { RootContext } = await import('../src/contexts/RootContext.ts')
    const { useKeyboardLayout } = await import('../src/hooks/useKeyboardLayout.ts')
    ;(RendererContext as any)._currentValue = renderer
    ;(RootContext as any)._currentValue = controller

    const result = useKeyboardLayout(layout)
    expect(result.layout).toEqual({ paddingBottom: 5, flex: 1 })

    controller.emit(25, 80)
    expect(layout.mock.calls.map(([arg]) => arg)).toEqual([
      { height: 5, targetHeight: 5 },
      { height: 25, targetHeight: 80 },
    ])
    expect(applyLayoutPropsMock).toHaveBeenCalledTimes(1)
    expect(applyLayoutPropsMock).toHaveBeenCalledWith(
      { native: 'view' },
      { paddingBottom: 25, flex: 1 },
      { paddingBottom: 5, flex: 1 },
    )
    expect(flushLayout).toHaveBeenCalledTimes(1)
    expect(stateCalls).toEqual([])

    controller.emit(80, 80)
    expect(flushLayout).toHaveBeenCalledTimes(2)
    expect(stateCalls).toEqual([{ height: 80, targetHeight: 80 }])

    effectCleanup?.()
  })

  it('skips imperative layout without renderer or mounted view ref, but still settles React state at rest', async () => {
    const controller = makeController(0)
    const layout = mock((keyboard: { height: number; targetHeight: number }) => ({ height: keyboard.height }))
    const stateCalls: Array<{ height: number; targetHeight: number }> = []
    let effectCleanup: undefined | (() => void)

    await mock.module('react', () => ({
      useContext(context: { _currentValue?: unknown }) {
        return context._currentValue
      },
      useRef(initialValue: unknown) {
        return { current: initialValue }
      },
      useState(initializer: unknown) {
        const initial = typeof initializer === 'function' ? (initializer as () => unknown)() : initializer
        return [initial, (next: { height: number; targetHeight: number }) => stateCalls.push(next)]
      },
      useLayoutEffect(callback: () => void | (() => void)) {
        const cleanup = callback()
        if (effectCleanup === undefined && typeof cleanup === 'function') effectCleanup = cleanup
      },
      createContext(defaultValue: unknown) {
        return { _currentValue: defaultValue }
      },
    }))

    const { RendererContext } = await import('../src/contexts/RendererContext.ts')
    const { RootContext } = await import('../src/contexts/RootContext.ts')
    const { useKeyboardLayout } = await import('../src/hooks/useKeyboardLayout.ts')
    ;(RendererContext as any)._currentValue = undefined
    ;(RootContext as any)._currentValue = controller

    const result = useKeyboardLayout(layout)
    expect(result.layout).toEqual({ height: 0 })

    controller.emit(10, 20)
    controller.emit(20, 20)

    expect(applyLayoutPropsMock).not.toHaveBeenCalled()
    expect(layout.mock.calls.map(([arg]) => arg)).toEqual([
      { height: 0, targetHeight: 0 },
    ])
    expect(stateCalls).toEqual([{ height: 20, targetHeight: 20 }])

    effectCleanup?.()
  })
})
