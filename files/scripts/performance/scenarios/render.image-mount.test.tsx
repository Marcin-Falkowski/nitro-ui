import { describe, expect, test, mock } from 'bun:test'
import React from 'react'

const rerender = mock(async (element: any) => {
  const root = element.props.children
  const children = root.props.children as any[]
  for (const child of children) {
    child.ref.current = { parent: {} as object, cornerRadius: child.props.style.cornerRadius }
  }
})

mock.module('nitro-ui-harness', () => ({
  render: async () => ({ rerender }),
  expect: (value: unknown) => ({ toBe: (expected: unknown) => expect(value).toBe(expected) }),
}))

const renderer = await import('./render')

describe('prepareImageMount', () => {
  test('mounts and verifies 256 rounded images', async () => {
    const scenario = await renderer.prepareImageMount()
    await scenario.run()
    expect(rerender).toHaveBeenCalledTimes(1)
    expect(() => scenario.verify()).not.toThrow()
  })
})
