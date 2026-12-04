import { afterAll, expect, mock, test } from 'bun:test'
import type { ReactNode } from 'react'

// Minimal native view double: records the properties the renderer assigns.
class FakeView {
  clipsToBounds = false
  cornerRadius = 0
  opacity = 1
  readonly layoutNodePtr = 1
  children: FakeView[] = []
  parent?: FakeView
  appendChild(child: FakeView) { child.parent = this; this.children.push(child) }
  insertBefore(child: FakeView) { this.appendChild(child) }
  removeChild(child: FakeView) { this.children = this.children.filter(c => c !== child) }
  setTintColor() {}
  setBorderColor() {}
  setBackgroundColor() {}
  getFrame() { return { x: 0, y: 0, width: 320, height: 60 } }
  getFrameInWindow() { return this.getFrame() }
  setFrame() {}
  setHidden() {}
  setTranslation() {}
  setScale() {}
  setRotation() {}
  setGestureRecognizers() {}
  afterUpdate() {}
  dispose() {}
}
class FakeImageView extends FakeView {}
const created: FakeView[] = []
const track = <T extends FakeView>(view: T): T => { created.push(view); return view }

const layoutMock = new Proxy({} as Record<string, unknown>, {
  get(_target, property) {
    if (property === 'NLNullNode') return () => 0
    if (property === 'NLNodeFromHandle') return (p: number) => p
    if (property === 'NLChildCount') return () => 0
    if (property === 'NLFirstChild') return () => 0
    if (typeof property === 'string' && property.startsWith('NL')) return () => {}
    return property
  },
})
const originalLayout = Object.getOwnPropertyDescriptor(globalThis, 'nitroLayout')
Object.defineProperty(globalThis, 'nitroLayout', { value: layoutMock, configurable: true })
afterAll(() => {
  if (originalLayout === undefined) Reflect.deleteProperty(globalThis, 'nitroLayout')
  else Object.defineProperty(globalThis, 'nitroLayout', originalLayout)
})

mock.module('../src/hybrids', () => ({
  Application: { createView: () => track(new FakeView()) },
  Label: FakeView,
}))
mock.module('../src/specs/Image/ImageView.nitro', () => ({
  ImageView: class extends FakeImageView { constructor() { super(); track(this) } },
}))

const { createNitroRenderer } = await import('../src/NitroRendererHostConfig')
const { RendererContext } = await import('../src/contexts/RendererContext')
const { Image } = await import('../src/components/Image/Image')

function renderImage(content: ReactNode): FakeImageView {
  created.length = 0
  const root = new FakeView()
  const renderer = createNitroRenderer(root as never)
  const reconciler = renderer.reconciler
  const fail = (error: unknown) => { throw error }
  const fiber = reconciler.createContainer({ rootView: root }, 1, null, false, false, 'test', fail, fail, fail, () => {}, null)
  reconciler.updateContainerSync(<RendererContext value={renderer}>{content}</RendererContext>, fiber, null, null)
  reconciler.flushSyncWork()
  const image = created.find(view => view instanceof FakeImageView)
  if (image instanceof FakeImageView) return image
  throw new Error('Expected a native image view')
}

// https://github.com/margelo/nitro-ui/issues/1151
test('an Image with a corner radius clips to it by default (React Native parity)', () => {
  const image = renderImage(<Image style={{ width: 100, height: 100, cornerRadius: 16 }} />)
  expect(image.cornerRadius).toBe(16)
  expect(image.clipsToBounds).toBe(true)
})

test('an Image without a corner radius does not need to clip', () => {
  const image = renderImage(<Image style={{ width: 100, height: 100 }} />)
  expect(image.clipsToBounds).toBe(false)
})
