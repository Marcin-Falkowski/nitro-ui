import { expect, mock, test } from 'bun:test'
import { createRef } from 'react'
import { List, createListDataSource, listView, mount } from './listHarness'
import { ScrollView } from '../src/components/ScrollView'
import type { ScrollEvent } from '../src/specs/ScrollEvent'

class FakeScrollHost {
  setOnScroll = mock((_callback?: (event: ScrollEvent) => void) => {})
}

test('List sets, updates, and clears onScroll', () => {
  const app = mount()
  type Types = { row: { title: string } }
  const source = createListDataSource<Types>()
  source.replaceData([{ key: 'a', type: 'row', data: { title: 'A' }, height: 60 }])
  const renderers = {
    row: ({ item }: { item: { data: { title: string } } }) => item.data.title,
  }
  const first = mock((_event: ScrollEvent) => {})
  const second = mock((_event: ScrollEvent) => {})

  app.render(<List dataSource={source} renderers={renderers} onScroll={first} />)
  const native = listView() as { setOnScroll: ReturnType<typeof mock> }
  expect(native.setOnScroll.mock.calls).toEqual([[first]])

  app.render(<List dataSource={source} renderers={renderers} onScroll={second} />)
  expect(native.setOnScroll.mock.calls).toEqual([[first], [undefined], [second]])

  app.unmount()
  expect(native.setOnScroll.mock.calls.at(-1)).toEqual([undefined])
})

test('ScrollView sets onScroll and exposes native ref', () => {
  const app = mount()
  const ref = createRef<FakeScrollHost>()
  const first = mock((_event: ScrollEvent) => {})
  const second = mock((_event: ScrollEvent) => {})
  let host: FakeScrollHost | null = null

  app.render(
    <ScrollView
      ref={value => {
        host = value as unknown as FakeScrollHost | null
        ref.current = value as unknown as FakeScrollHost | null
      }}
      onScroll={first}
    />,
  )

  if (host === null) throw new Error('ScrollView ref was not attached')
  expect(ref.current).toBe(host)
  expect(host.setOnScroll.mock.calls).toEqual([[first]])

  app.render(<ScrollView ref={ref as never} onScroll={second} />)
  if (ref.current === null) throw new Error('ScrollView ref was cleared unexpectedly')
  expect(ref.current.setOnScroll.mock.calls).toEqual([[first], [undefined], [second]])

  app.unmount()
  expect(ref.current).toBeNull()
  expect(host.setOnScroll.mock.calls.at(-1)).toEqual([undefined])
})
