import { expect, test } from 'bun:test'
import { createRef } from 'react'
import { List, createListDataSource, listView, mount } from './listHarness'
import type { ListRef } from '../src/components/List/List'

test('ListRef forwards scrollToItem with defaults and validates alignment', () => {
  type Types = { row: { title: string } }
  const app = mount()
  const source = createListDataSource<Types>()
  source.replaceData([
    { key: '1', type: 'row', data: { title: 'One' }, height: 60 },
    { key: '50', type: 'row', data: { title: 'Fifty' }, height: 60 },
  ])
  const ref = createRef<ListRef<Types>>()
  app.render(<List ref={ref} dataSource={source} renderers={{ row: () => null }} />)

  const native = listView() as typeof listView extends (...args: any[]) => infer R ? R & {
    scrollToItemId?: (id: string, alignment: number, animated: boolean) => void
  } : never

  const calls: Array<[string, number, boolean]> = []
  native.scrollToItemId = (id, alignment, animated) => {
    calls.push([id, alignment, animated])
  }

  ref.current?.scrollToItem({ type: 'row', key: '50', alignment: 0.5, animated: true })
  ref.current?.scrollToItem({ type: 'row', key: '1' })

  expect(calls).toEqual([
    ['row:50', 0.5, true],
    ['row:1', 0, false],
  ])
  expect(() => ref.current?.scrollToItem({ type: 'row', key: '1', alignment: 2 })).toThrow(
    'List alignment must be finite and between 0 and 1.',
  )

  app.unmount()
})
