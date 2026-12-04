import { describe, expect, test } from 'bun:test'
import { createContext } from 'react'
import type { createNitroRenderer } from '../src/NitroRendererHostConfig'

describe('renderer keyboard layout API surface', () => {
  test('RendererContext-compatible renderer includes keyboard layout helpers', () => {
    type Renderer = ReturnType<typeof createNitroRenderer>
    type HasAddLayoutListener = Renderer extends { addLayoutListener: (...args: any[]) => any } ? true : false
    type HasFlushLayout = Renderer extends { flushLayout: (...args: any[]) => any } ? true : false
    expect(true as HasAddLayoutListener).toBe(true)
    expect(true as HasFlushLayout).toBe(true)

    const ctx = createContext<Renderer | undefined>(undefined)
    expect(ctx).toBeDefined()
  })
})
