import { describe, expect, test } from 'bun:test'
import { applyStyleProps, containerStylePropSetters } from '../StylePropSetters'

describe('androidBoxShadowRenderer style setter', () => {
  test('sends unchanged boxShadow list when override is removed', () => {
    const calls: Array<{ shadows: unknown[]; renderEffectOnAndroid?: boolean }> = []
    const view = {
      setBoxShadows(shadows: unknown[], renderEffectOnAndroid?: boolean) {
        calls.push({ shadows, renderEffectOnAndroid })
      },
    } as never

    const shadow = { offsetX: 0, offsetY: 4, blurRadius: 12, color: '#00000066' } as const
    const previousProps = {
      boxShadow: [shadow],
      androidBoxShadowRenderer: 'renderEffect' as const,
    }
    const props = {
      boxShadow: [shadow],
    }

    applyStyleProps(view, props, previousProps, containerStylePropSetters)

    expect(calls).toHaveLength(1)
    expect(calls[0]?.renderEffectOnAndroid).toBe(false)
    expect(calls[0]?.shadows).toHaveLength(1)
  })

  test('does not send duplicate native updates when boxShadow and renderer both change together', () => {
    const calls: Array<{ shadows: unknown[]; renderEffectOnAndroid?: boolean }> = []
    const view = {
      setBoxShadows(shadows: unknown[], renderEffectOnAndroid?: boolean) {
        calls.push({ shadows, renderEffectOnAndroid })
      },
    } as never

    const previousProps = {
      boxShadow: [{ offsetX: 0, offsetY: 2, blurRadius: 6, color: '#00000033' }],
    }
    const props = {
      boxShadow: [{ offsetX: 1, offsetY: 3, blurRadius: 8, color: '#00000066' }],
      androidBoxShadowRenderer: 'renderEffect' as const,
    }

    applyStyleProps(view, props, previousProps, containerStylePropSetters)

    expect(calls).toHaveLength(1)
    expect(calls[0]?.renderEffectOnAndroid).toBe(true)
    expect(calls[0]?.shadows).toHaveLength(1)
  })
})
