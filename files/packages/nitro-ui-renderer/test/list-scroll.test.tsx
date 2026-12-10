import { expect, test, beforeEach } from 'bun:test'
import { createRef } from 'react'
import { listItemId, type ListItem } from '../src/components/List/ListDataSource'
import type { ListRef } from '../src/components/List/List'
import { FakeListView, List, ListDataSource, Text, listView, mount } from './listHarness'

type Types = { row: { title: string } }
type Call = [string, number, boolean]

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const proto = FakeListView.prototype as any
const originalApply = proto.applySnapshot
let deferApplied = false
const deferred: (() => void)[] = []
const calls: Call[] = []
proto.scrollToItemId = function (id: string, alignment: number, animated: boolean) {
  calls.push([id, alignment, animated])
}
proto.applySnapshot = function (items: unknown, animated: boolean, render: unknown, onApplied: () => void) {
  if (!deferApplied) return originalApply.call(this, items, animated, render, onApplied)
  return originalApply.call(this, items, animated, render, () => { deferred.push(onApplied) })
}

beforeEach(() => { deferApplied = false; deferred.length = 0; calls.length = 0 })

function row(index: number): ListItem<Types> {
  return { key: `row-${index}`, type: 'row', data: { title: `Row ${index}` }, height: 60 }
}

function setup(count = 20) {
  const app = mount()
  const source = new ListDataSource<Types>()
  source.replaceData(Array.from({ length: count }, (_, i) => row(i)))
  const ref = createRef<ListRef<Types>>()
  const renderers = { row: ({ item }: { item: ListItem<Types> }) => <Text>{item.data.title}</Text> }
  app.render(<List ref={ref} dataSource={source} renderers={renderers} />)
  const list = listView()
  const idOf = (key: string) => listItemId('row', key)
  const hasRow = (key: string) => list.descriptors.some(d => d.id === listItemId('row', key))
  const flush = () => app.renderer.flushSync(() => { const next = deferred.shift(); if (next === undefined) throw new Error('nothing deferred'); next() })
  return { app, source, ref, list, idOf, hasRow, flush }
}

test('ref is attached and scrollToItem uses defaults alignment 0, animated false', () => {
  const { app, ref, idOf, hasRow } = setup()
  expect(ref.current).not.toBeNull()
  expect(hasRow('row-5')).toBe(true)
  ref.current!.scrollToItem({ type: 'row', key: 'row-5' })
  ref.current!.scrollToItem({ type: 'row', key: 'row-7', alignment: 0.5, animated: true })
  expect(calls).toEqual([[idOf('row-5'), 0, false], [idOf('row-7'), 0.5, true]])
  app.unmount()
})

test('a missing key is forwarded as an id native will ignore', () => {
  const { app, ref, idOf } = setup()
  ref.current!.scrollToItem({ type: 'row', key: 'nope' })
  expect(calls).toEqual([[idOf('nope'), 0, false]])
  app.unmount()
})

test('invalid alignment throws RangeError without a native call', () => {
  const { app, ref } = setup()
  for (const alignment of [-0.1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
    expect(() => ref.current!.scrollToItem({ type: 'row', key: 'row-1', alignment })).toThrow(RangeError)
  }
  expect(calls).toEqual([])
  app.unmount()
})

test('scroll requested while a snapshot is applying waits for onApplied', () => {
  const { app, source, ref, idOf, hasRow, flush } = setup()
  deferApplied = true
  source.insertItem(20, row(20))
  expect(hasRow('row-20')).toBe(true)
  ref.current!.scrollToItem({ type: 'row', key: 'row-20', animated: true })
  expect(calls).toEqual([])
  expect(deferred.length).toBe(1)
  flush()
  expect(calls).toEqual([[idOf('row-20'), 0, true]])
  app.unmount()
})

test('scroll after a queued second snapshot waits for that revision; newer request supersedes', () => {
  const { app, source, ref, idOf, hasRow, flush } = setup()
  deferApplied = true
  source.insertItem(20, row(20))
  source.insertItem(21, row(21))
  expect(hasRow('row-21')).toBe(false)
  ref.current!.scrollToItem({ type: 'row', key: 'row-20', alignment: 1 })
  ref.current!.scrollToItem({ type: 'row', key: 'row-21', alignment: 0.25 })
  expect(calls).toEqual([])
  flush()
  // First revision done, but the request targets the queued revision.
  expect(calls).toEqual([])
  expect(deferred.length).toBe(1)
  expect(hasRow('row-21')).toBe(true)
  flush()
  expect(calls).toEqual([[idOf('row-21'), 0.25, false]])
  app.unmount()
})

test('unmount drops a pending scroll and the ref', () => {
  const { app, source, ref, flush } = setup()
  deferApplied = true
  source.insertItem(20, row(20))
  const handle = ref.current!
  handle.scrollToItem({ type: 'row', key: 'row-20' })
  app.unmount()
  if (deferred.length > 0) flush()
  expect(calls).toEqual([])
  expect(ref.current).toBeNull()
  // A stale handle is a no-op after unmount.
  handle.scrollToItem({ type: 'row', key: 'row-1' })
  expect(calls).toEqual([])
})
