import { expect, mock, test } from 'bun:test'
import { FakeView, created, mount } from './listHarness'

class FakeImage {
  constructor(readonly id: string) {}
  width = 16
  equals(other: unknown) { return other === this }
}
const loads: { name: string; options: unknown }[] = []
class FakeImageView extends FakeView {
  imageAssignments: unknown[] = []
  private current: unknown = undefined
  get image(): unknown { return this.current }
  set image(value: unknown) { this.imageAssignments.push(value); this.current = value }
  resizeMode?: string
  decodeSize?: string
  recyclingKey?: string
  androidEnableHardwareBitmap?: boolean
  constructor() { super('image') }
  setTintColor(_color?: number) {}
  setDropShadows(_shadows: unknown[]) {}
}
mock.module('../src/specs/Image/ImageView.nitro', () => ({ ImageView: FakeImageView }))
mock.module('../src/specs/Image/ImageFactory.nitro', () => ({
  ImageFactory: {
    loadFromSymbol(name: string, options?: { weight?: string; scale?: string }) {
      loads.push({ name: name, options: options === undefined ? undefined : { ...options } })
      if (name.startsWith('missing')) throw new Error(`No Image with the symbol name "${name}" found!`)
      return new FakeImage(`${name}:${options?.weight}:${options?.scale}`)
    },
  },
}))
const { Image } = await import('../src/components/Image/Image')
const { loadSymbolImage, isSameSymbol } = await import('../src/components/Image/SymbolSource')
const AnyImage = Image as unknown as (props: Record<string, unknown>) => null

function imageViews(): FakeImageView[] {
  return created.filter((view): view is FakeImageView => view instanceof FakeImageView)
}
function loadsOf(name: string) { return loads.filter(load => load.name === name) }

test('inline literal for the same symbol neither reloads nor reassigns', () => {
  const app = mount()
  for (let i = 0; i < 5; i++) {
    app.render(<AnyImage image={{ sfSymbol: 'star', weight: 'bold' }} resizeMode="contain" />)
  }
  const [view] = imageViews()
  if (view === undefined) throw new Error('no image view')
  console.log('inline: loads', loadsOf('star').length, 'assignments', view.imageAssignments.length)
  expect(loadsOf('star')).toEqual([{ name: 'star', options: { weight: 'bold', scale: undefined } }])
  expect(view.imageAssignments).toHaveLength(1)
  expect((view.image as FakeImage).id).toBe('star:bold:undefined')
  app.unmount()
})

test('views with the same symbol share one native image', () => {
  const app = mount()
  app.render(<>{[0, 1, 2, 3].map(key => <AnyImage key={key} image={{ sfSymbol: 'heart', weight: 'regular' }} />)}</>)
  const views = imageViews()
  expect(views).toHaveLength(4)
  const first = views[0]?.image
  for (const view of views) expect(view.image).toBe(first)
  expect(loadsOf('heart')).toHaveLength(1)
  app.unmount()
})

test('changing weight or scale loads a new image, and returning reuses the first', () => {
  const app = mount()
  app.render(<AnyImage image={{ sfSymbol: 'bell', weight: 'regular' }} />)
  const [view] = imageViews()
  if (view === undefined) throw new Error('no image view')
  const regular = view.image
  app.render(<AnyImage image={{ sfSymbol: 'bell', weight: 'black' }} />)
  expect((view.image as FakeImage).id).toBe('bell:black:undefined')
  app.render(<AnyImage image={{ sfSymbol: 'bell', weight: 'black', scale: 'large' }} />)
  expect((view.image as FakeImage).id).toBe('bell:black:large')
  app.render(<AnyImage image={{ sfSymbol: 'bell', weight: 'regular' }} />)
  expect(view.image).toBe(regular)
  expect(loadsOf('bell')).toHaveLength(3)
  expect(view.imageAssignments).toHaveLength(4)
  app.unmount()
})

test('removing then restoring the same symbol shows it again', () => {
  const app = mount()
  app.render(<AnyImage image={{ sfSymbol: 'tray' }} />)
  const [view] = imageViews()
  if (view === undefined) throw new Error('no image view')
  const symbol = view.image
  app.render(<AnyImage />)
  expect(view.image).toBeUndefined()
  app.render(<AnyImage image={{ sfSymbol: 'tray' }} />)
  expect(view.image).toBe(symbol)
  app.render(<AnyImage image={undefined} />)
  expect(view.image).toBeUndefined()
  app.render(<AnyImage image={{ sfSymbol: 'tray' }} />)
  expect(view.image).toBe(symbol)
  app.unmount()
})

test('symbol -> native image -> same symbol shows the symbol again', () => {
  const app = mount()
  const native = new FakeImage('native')
  app.render(<AnyImage image={{ sfSymbol: 'folder', scale: 'small' }} />)
  const [view] = imageViews()
  if (view === undefined) throw new Error('no image view')
  const symbol = view.image
  app.render(<AnyImage image={native} />)
  expect(view.image).toBe(native)
  app.render(<AnyImage image={{ sfSymbol: 'folder', scale: 'small' }} />)
  expect(view.image).toBe(symbol)
  expect(loadsOf('folder')).toHaveLength(1)
  app.unmount()
})

test('materialSymbol throws; failed loads are not cached', () => {
  expect(() => loadSymbolImage({ materialSymbol: 'star' })).toThrow(/Material Symbols are not supported yet, so "star"/)
  expect(isSameSymbol({ materialSymbol: 'a' }, { materialSymbol: 'a' })).toBe(true)
  expect(isSameSymbol({ sfSymbol: 'star' }, { materialSymbol: 'star' })).toBe(false)
  expect(isSameSymbol({ sfSymbol: 'star' }, { sfSymbol: 'star', weight: 'bold' })).toBe(false)
  const missing = { sfSymbol: 'missing.symbol' } as unknown as Parameters<typeof loadSymbolImage>[0]
  expect(() => loadSymbolImage(missing)).toThrow(/No Image with the symbol name/)
  expect(() => loadSymbolImage(missing)).toThrow(/No Image with the symbol name/)
  expect(loadsOf('missing.symbol')).toHaveLength(2)
})
