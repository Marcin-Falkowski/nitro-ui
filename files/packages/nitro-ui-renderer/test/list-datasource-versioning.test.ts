import { expect, test } from 'bun:test'
import { createListDataSource } from '../src/components/List/ListDataSource'

test('replaceData without comparators gives retained rows new versions', () => {
  const source = createListDataSource<{ row: { title: string } }>()
  const snapshots: { versions: number[]; titles: string[] }[] = []
  const unsubscribe = source.subscribe((snapshot) => {
    snapshots.push({
      versions: snapshot.entries.map((entry) => entry.version),
      titles: snapshot.entries.map((entry) => entry.item.data.title),
    })
  })

  source.replaceData([
    { key: 'a', type: 'row', data: { title: 'A' }, height: 10 },
    { key: 'b', type: 'row', data: { title: 'B' }, height: 10 },
  ])
  source.replaceData([
    { key: 'a', type: 'row', data: { title: 'A' }, height: 10 },
    { key: 'b', type: 'row', data: { title: 'B' }, height: 10 },
    { key: 'c', type: 'row', data: { title: 'C' }, height: 10 },
  ])
  unsubscribe()

  expect(snapshots).toHaveLength(2)
  expect(snapshots[0]?.versions).toEqual([1, 2])
  expect(snapshots[1]?.versions).toEqual([3, 4, 5])
})

test('replaceData with comparator preserves versions for unchanged retained rows', () => {
  const source = createListDataSource<{ row: { title: string } }>({
    isContentEqualByType: {
      row: (oldItem, newItem) => oldItem.data.title === newItem.data.title,
    },
  })
  const snapshots: { versions: number[]; titles: string[] }[] = []
  const unsubscribe = source.subscribe((snapshot) => {
    snapshots.push({
      versions: snapshot.entries.map((entry) => entry.version),
      titles: snapshot.entries.map((entry) => entry.item.data.title),
    })
  })

  source.replaceData([
    { key: 'a', type: 'row', data: { title: 'A' }, height: 10 },
    { key: 'b', type: 'row', data: { title: 'B' }, height: 10 },
  ])
  source.replaceData([
    { key: 'a', type: 'row', data: { title: 'A' }, height: 10 },
    { key: 'b', type: 'row', data: { title: 'B2' }, height: 10 },
    { key: 'c', type: 'row', data: { title: 'C' }, height: 10 },
  ])
  unsubscribe()

  expect(snapshots).toHaveLength(2)
  expect(snapshots[0]?.versions).toEqual([1, 2])
  expect(snapshots[1]?.versions).toEqual([1, 3, 4])
})
