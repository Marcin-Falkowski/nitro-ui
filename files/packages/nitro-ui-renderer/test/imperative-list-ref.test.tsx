import { createRef } from 'react'
import { expect, test } from 'bun:test'
import { List, createListDataSource, listView, mount, type FakeListView } from './listHarness'

type Types = { row: { title: string } }

test('ListRef forwards scrollToItem defaults and validates alignment', () => {
  const app = mount()
  const source = createListDataSource<Types>()
  source.replaceData([
    { key: '1', type: 'row', data: { title: 'One' }, height: 60 },
    { key: '50', type: 'row', data: { title: 'Fifty' }, height: 60 },
  ])
  const ref = createRef<{ scrollToItem(options: { type: 'row'; key: string; alignment?: number; animated?: boolean }): void }>()
  app.render(<List ref={ref} dataSource={source} renderers={{ row: () => null }} />)

  const native = listView() as FakeListView & { scrollCalls?: Array<[string, number, boolean]> }
  expect(native.scrollCalls ?? []).toEqual([])

  ref.current?.scrollToItem({ type: 'row', key: '50', alignment: 0.5, animated: true })
  ref.current?.scrollToItem({ type: 'row', key: '1' })

  expect(native.scrollCalls).toEqual([
    ['row:50', 0.5, true],
    ['row:1', 0, false],
  ])
  expect(() => ref.current?.scrollToItem({ type: 'row', key: '1', alignment: 2 })).toThrow(
    'List alignment must be finite and between 0 and 1.',
  )
  app.unmount()
})
