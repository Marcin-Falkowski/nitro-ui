import { describe, expect, mock, test } from 'bun:test'
import React from 'react'

mock.module('../src/hybrids.ts', () => {
  class Label {
    text?: string
    runs?: unknown
    isUserInteractionEnabled?: boolean
    color?: number
    fontSize?: number
    fontWeight?: string
    font?: unknown
    textAlign?: string
    lineHeight?: number
    numberOfLines?: number
    ellipsizeMode?: string
    textDecorationLine?: string
    gestureRecognizers?: unknown
  }
  return { Label }
})

describe('Text mixed content handling', () => {
  test('keeps text prop content before nested styled child', async () => {
    const { Text } = await import('../src/components/Text')

    const element = Text({
      text: 'Hello ',
      children: React.createElement(Text, { fontWeight: 'bold' }, 'world'),
    })

    expect(element.props.runs).toEqual([
      { text: 'Hello ' },
      { text: 'world', fontWeight: 'bold' },
    ])
  })

  test('plain string children still use host text path', async () => {
    const { Text } = await import('../src/components/Text')

    const element = Text({ text: 'ignored', children: 'child' })

    expect(element.props.children).toBe('child')
    expect(element.props.runs).toBeUndefined()
  })
})
