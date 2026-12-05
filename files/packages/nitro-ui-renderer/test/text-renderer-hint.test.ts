import { beforeEach, describe, expect, mock, test } from 'bun:test'

const loadModule = async () => {
  mock.module('nitro-ui-core', () => ({ Platform: { OS: 'ios' } }))
  return import('../src/createTextRendererHint')
}

type FakeView = { getFrame(): { x: number; y: number; width: number; height: number } }

function fakeView(height: number): FakeView {
  return {
    getFrame() {
      return { x: 0, y: 0, width: 200, height }
    },
  }
}

function fiber(ownerName?: string, children?: unknown) {
  if (ownerName === undefined) {
    return {}
  }
  return {
    _debugOwner: {
      type: { name: ownerName },
      memoizedProps: { children },
    },
  }
}

beforeEach(() => {
  Object.defineProperty(globalThis, '__DEV__', { value: true, configurable: true })
  mock.restore()
})

describe('createTextRendererHint', () => {
  test('warns once for repeated numberOfLines={1} text in one owner', async () => {
    const { createTextRendererHint } = await loadModule()
    const warn = mock(console, 'warn', () => {})
    const hint = createTextRendererHint()!

    hint.track(fakeView(17) as never, { numberOfLines: 1, children: '9.99' } as never, fiber('Price', '9.99'))
    hint.track(fakeView(17) as never, { numberOfLines: 1, children: '8.99' } as never, fiber('Price', '8.99'))
    hint.report()

    expect(warn.mock.calls).toHaveLength(1)
    expect(String(warn.mock.calls[0]?.[0])).toContain('A Text in Price')
    expect(String(warn.mock.calls[0]?.[0])).toContain('numberOfLines={1}')
  })

  test('reports only one fits-on-one-line hint for multiple texts from the same owner', async () => {
    const { createTextRendererHint } = await loadModule()
    const warn = mock(console, 'warn', () => {})
    const hint = createTextRendererHint()!

    hint.track(fakeView(17) as never, { children: 'Short' } as never, fiber('Caption', 'Short'))
    hint.track(fakeView(17) as never, { children: 'Also short' } as never, fiber('Caption', 'Also short'))
    hint.report()

    expect(warn.mock.calls).toHaveLength(1)
    expect(String(warn.mock.calls[0]?.[0])).toContain('fits on one line')
    expect(String(warn.mock.calls[0]?.[0])).toContain('A Text in Caption')
  })

  test('explicit iosRenderer label silences the hint', async () => {
    const { createTextRendererHint } = await loadModule()
    const warn = mock(console, 'warn', () => {})
    const hint = createTextRendererHint()!

    hint.track(fakeView(17) as never, { numberOfLines: 1, iosRenderer: 'label', children: 'Short' } as never, fiber('Caption', 'Short'))
    hint.report()

    expect(warn.mock.calls).toHaveLength(0)
  })
})
