import { expect, mock, test } from 'bun:test'
import { createRef } from 'react'
import type { ScrollView as NativeScrollView } from '../src/specs/ScrollView.nitro'
import { FakeView, List, createListDataSource, listView, mount } from './listHarness'
import { ScrollView, type ScrollViewRef } from '../src/components/ScrollView'
import type { ListRef } from '../src/components/List/List'

class FakeScrollView extends FakeView implements Pick<NativeScrollView, 'scrollTo' | 'setOnScroll'> {
  scrollTo = mock((_options) => {})
  setOnScroll(_callback?: (event: unknown) => void) {}
}

test('ListRef forwards scrollToItem and validates alignment', () => {
  type Types = { row: { title: string } }
  const app = mount()
  const source = createListDataSource<Types>()
  source.replaceData([
    { key: '1', type: 'row', data: { title: 'One' }, height: 60 },
    { key: '50', type: 'row', data: { title: 'Fifty' }, height: 60 },
  ])
  const ref = createRef<ListRef<Types>>()

  app.render(<List ref={ref} dataSource={source} renderers={{ row: () => null }} />)

  const native = listView() as unknown as { scrollToItemId?: ReturnType<typeof mock> }
  native.scrollToItemId = mock(() => {})

  ref.current?.scrollToItem({ type: 'row', key: '50', alignment: 0.5, animated: true })
  expect(native.scrollToItemId).toHaveBeenCalledWith('row:50', 0.5, true)
  expect(() => ref.current?.scrollToItem({ type: 'row', key: '1', alignment: 2 })).toThrow(
    'List alignment must be finite and between 0 and 1.',
  )

  app.unmount()
})

test('ScrollView ref exposes native scrollTo', () => {
  const app = mount()
  const ref = createRef<ScrollViewRef>()
  const native = new FakeScrollView('scroll') as unknown as ScrollViewRef

  app.render(<ScrollView ref={ref} />)
  ;(ref as { current: ScrollViewRef | null }).current = native

  ref.current?.scrollTo({ y: 240, animated: true })
  expect((native as unknown as FakeScrollView).scrollTo).toHaveBeenCalledWith({ y: 240, animated: true })

  app.unmount()
})
