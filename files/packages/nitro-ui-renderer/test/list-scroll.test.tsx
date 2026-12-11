import { expect, test } from 'bun:test'
import { createRef } from 'react'
import type { ListItem } from '../src/components/List/ListDataSource'
import type { ListRef } from '../src/components/List/List'
import { List, ListDataSource, Text, listView, mount } from './listHarness'

type Types = { row: { title: string } }
function row(index: number, title = `Row ${index}`): ListItem<Types> {
  return { key: `row-${index}`, type: 'row', data: { title: title }, height: 60 }
}
function rows(count = 100): ListItem<Types>[] {
  return Array.from({ length: count }, (_, index) => row(index))
}

function setup(config: ConstructorParameters<typeof ListDataSource<Types>>[0] = {}) {
  const app = mount()
  const source = new ListDataSource<Types>(config)
  source.replaceData(rows())
  const ref = createRef<ListRef<Types>>()
  const renderers = { row: ({ item }: { item: ListItem<Types> }) => <Text>{item.data.title}</Text> }
  app.render(<List ref={ref} dataSource={source} renderers={renderers} />)
  const list = listView()
  const calls: unknown[][] = []
  const log: string[] = []
  Object.assign(list, { scrollToItemId: (...args: unknown[]) => { calls.push(args); log.push(`scroll:${String(args[0])}`) } })
  const original = list.applySnapshot.bind(list)
  const deferred: (() => void)[] = []
  let defer = false
  list.applySnapshot = (items, animated, render, onApplied) => {
    log.push(`apply:${items.length}`)
    original(items, animated, render, () => {
      if (defer) deferred.push(() => { log.push(`applied:${items.length}`); onApplied() })
      else onApplied()
    })
  }
  return {
    app, source, ref, list, calls, log,
    deferApplies(value: boolean) { defer = value },
    finishNext() { const next = deferred.shift(); if (next === undefined) throw new Error('nothing deferred'); app.renderer.flushSync(next) },
    deferredCount() { return deferred.length },
  }
}

function idAt(list: ReturnType<typeof listView>, index: number): string {
  const descriptor = list.descriptors[index]
  if (descriptor === undefined) throw new Error(`no descriptor at ${index}`)
  return descriptor.id
}

test('scrollToItem forwards the native id with defaults when native is current', () => {
  const { ref, list, calls, app } = setup()
  expect(ref.current).not.toBeNull()
  ref.current?.scrollToItem({ type: 'row', key: 'row-50', alignment: 0.5, animated: true })
  ref.current?.scrollToItem({ type: 'row', key: 'row-1' })
  expect(calls).toEqual([[idAt(list, 50), 0.5, true], [idAt(list, 1), 0, false]])
  app.unmount()
})

test('a scroll requested while a snapshot is applying waits until native has the rows', () => {
  const t = setup()
  t.deferApplies(true)
  t.source.insertItem(0, row(1000))
  expect(t.deferredCount()).toBe(1)
  t.ref.current?.scrollToItem({ type: 'row', key: 'row-1000', alignment: 1, animated: true })
  expect(t.calls).toEqual([])
  t.finishNext()
  expect(t.calls).toEqual([[idAt(t.list, 0), 1, true]])
  expect(t.log.slice(-3)).toEqual(['apply:101', 'applied:101', `scroll:${idAt(t.list, 0)}`])
  t.app.unmount()
})

test('a scroll requested with a queued newer snapshot waits for that snapshot too', () => {
  const t = setup()
  t.deferApplies(true)
  t.source.insertItem(0, row(1000))
  t.source.insertItem(0, row(2000))
  t.ref.current?.scrollToItem({ type: 'row', key: 'row-2000' })
  t.finishNext()
  // First snapshot (101 rows) is done, the queued one (102 rows) was just sent.
  expect(t.calls).toEqual([])
  expect(t.deferredCount()).toBe(1)
  t.finishNext()
  expect(t.calls).toEqual([[idAt(t.list, 0), 0, false]])
  expect(t.list.descriptors.length).toBe(102)
  t.app.unmount()
})

test('only the latest waiting scroll is sent', () => {
  const t = setup()
  t.deferApplies(true)
  t.source.insertItem(0, row(1000))
  t.ref.current?.scrollToItem({ type: 'row', key: 'row-10', animated: true })
  t.ref.current?.scrollToItem({ type: 'row', key: 'row-20', alignment: 0.25 })
  t.finishNext()
  expect(t.calls).toEqual([[idAt(t.list, 21), 0.25, false]])
  t.app.unmount()
})

test('an equivalent queued replacement still releases a waiting scroll', () => {
  const t = setup({ isContentEqualByType: { row: (a, b) => a.data.title === b.data.title } })
  t.deferApplies(true)
  const changed = rows()
  changed[0] = row(0, 'Changed')
  t.source.replaceData(changed)
  const same = rows()
  same[0] = row(0, 'Changed')
  t.source.replaceData(same)
  t.ref.current?.scrollToItem({ type: 'row', key: 'row-5' })
  expect(t.calls).toEqual([])
  t.finishNext()
  expect(t.deferredCount()).toBe(0)
  expect(t.calls).toEqual([[idAt(t.list, 5), 0, false]])
  t.app.unmount()
})

test('invalid alignment throws a RangeError and does not reach native', () => {
  const t = setup()
  for (const alignment of [-0.1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
    expect(() => t.ref.current?.scrollToItem({ type: 'row', key: 'row-1', alignment })).toThrow(RangeError)
  }
  expect(t.calls).toEqual([])
  t.app.unmount()
})
