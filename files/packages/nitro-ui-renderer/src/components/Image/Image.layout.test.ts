import { describe, expect, test } from 'bun:test'
import { Image } from './Image'

class MockImageView {
  clipsToBounds = true
  image: unknown = undefined
  recyclingKey: unknown = undefined
  decodeSize: unknown = undefined
  resizeMode: unknown = undefined
  cornerRadius: unknown = undefined
  borderWidth: unknown = undefined
  opacity: unknown = undefined
  backgroundColor: unknown = undefined
  // Layout setter touches layout node through applyLayoutProps, so we avoid that path by
  // exercising only the post-apply reset branch with identical layout object references.
  layoutNodePtr = 1
}

describe('Image layout overflow reset behavior', () => {
  test('restores clipsToBounds when overflow is removed after being visible', () => {
    const view = new MockImageView()
    view.clipsToBounds = false
    const previousLayout = { overflow: 'visible' as const }
    const nextLayout = {}

    ;(Image as any).setters.layout(view, nextLayout, previousLayout)

    expect(view.clipsToBounds).toBe(true)
  })

  test('does not override explicit visible overflow removal logic when overflow still present', () => {
    const view = new MockImageView()
    view.clipsToBounds = false
    const layout = { overflow: 'visible' as const }

    ;(Image as any).setters.layout(view, layout, layout)

    expect(view.clipsToBounds).toBe(false)
  })
})
