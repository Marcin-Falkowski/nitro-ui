import { expect, test } from 'bun:test'
import { List } from '../src/components/List/List'
import { createListDataSource, listView, mount } from './listHarness'

test('List attaches onScroll callback and clears it on unmount', () => {
  const app = mount()
  type Types = { row: { title: string } }
  const source = createListDataSource<Types>()
  source.replaceData([{ key: 'a', type: 'row', data: { title: 'A' }, height: 60 }])
  const events: Array<{ x: number; y: number }> = []
  const onScroll = (event: { contentOffset: { x: number; y: number } }) => {
    events.push({ x: event.contentOffset.x, y: event.contentOffset.y })
  }
  const renderers = {
    row: ({ item }: { item: { data: { title: string } } }) => item.data.title,
  }

  app.render(<List dataSource={source} renderers={renderers} onScroll={onScroll} />)
  const list = listView()
  expect(list.onScroll).toBe(onScroll)

  list.onScroll?.({ contentOffset: { x: 12.5, y: 34.25 } })
  expect(events).toEqual([{ x: 12.5, y: 34.25 }])

  app.unmount()
  expect(list.onScroll).toBeUndefined()
})
