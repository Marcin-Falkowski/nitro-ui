import { expect, test } from 'bun:test'
import { Image } from '../src/components/Image/Image'

class FakeImageView {
  clipsToBounds = false
  readonly layoutNodePtr = 1
  image?: unknown
  recyclingKey?: unknown
  decodeSize?: unknown
  resizeMode?: unknown
  cornerRadius = 0
  borderWidth?: number
  opacity = 1
  backgroundColor?: number
  setFrame(_value: unknown) {}
}

test('Image restores default clipping when overflow is removed after visible', () => {
  const view = new FakeImageView()

  ;(Image as any).setters.layout(
    view,
    { width: 16, height: 16 },
    { width: 16, height: 16, overflow: 'visible' },
  )

  expect(view.clipsToBounds).toBe(true)
})

test('Image keeps explicit visible overflow unclipped', () => {
  const view = new FakeImageView()

  ;(Image as any).setters.layout(
    view,
    { width: 16, height: 16, overflow: 'visible' },
    { width: 16, height: 16, overflow: 'visible' },
  )

  expect(view.clipsToBounds).toBe(false)
})
