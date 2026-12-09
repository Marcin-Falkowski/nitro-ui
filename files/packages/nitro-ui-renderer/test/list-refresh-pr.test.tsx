import { expect, test } from 'bun:test'
import { useState } from 'react'
import type { ListItem } from '../src/components/List/ListDataSource'
import { List, Text, createListDataSource, listView, mount } from './listHarness'

type Types = { row: { id: string } }
function rows(n: number): ListItem<Types>[] {
  return Array.from({ length: n }, (_, i) => ({ key: `k${i}`, type: 'row', data: { id: `k${i}` }, height: 60 }))
}
const renderers = { row: ({ item }: { item: ListItem<Types> }) => <Text>{item.key}</Text> }

function instrument() {
  const list = listView()
  const calls: boolean[] = []
  const original = list.setRefreshControl.bind(list)
  list.setRefreshControl = ((onRefresh: () => void, refreshing: boolean) => {
    calls.push(refreshing)
    original(onRefresh)
  }) as typeof list.setRefreshControl
  const callback = () => {
    const cb = list.refreshCallback
    if (cb === undefined) throw new Error('no refresh callback installed')
    return cb
  }
  return { list, calls, callback }
}

test('early-return onRefresh: native receives refreshing=false after each pull', () => {
  const app = mount()
  const source = createListDataSource<Types>()
  source.replaceData(rows(3))
  let invoked = 0
  const onRefresh = () => { invoked += 1 }
  app.render(<List dataSource={source} renderers={renderers} refreshControl={{ refreshing: false, onRefresh }} />)
  const { calls, callback } = instrument()
  app.renderer.flushSync(() => callback()())
  console.log('early-return calls after pull 1:', JSON.stringify(calls))
  expect(invoked).toBe(1)
  expect(calls).toEqual([false])
  app.renderer.flushSync(() => callback()())
  console.log('early-return calls after pull 2:', JSON.stringify(calls))
  expect(invoked).toBe(2)
  expect(calls).toEqual([false, false])
  app.unmount()
})

test('sync true->false onRefresh: native receives refreshing=false after pull', () => {
  const app = mount()
  const source = createListDataSource<Types>()
  source.replaceData(rows(3))
  let invoked = 0
  function Screen() {
    const [refreshing, setRefreshing] = useState(false)
    const onRefresh = () => {
      invoked += 1
      setRefreshing(true)
      source.replaceData(rows(5))
      setRefreshing(false)
    }
    return <List dataSource={source} renderers={renderers} refreshControl={{ refreshing, onRefresh }} />
  }
  app.render(<Screen />)
  const { calls, callback } = instrument()
  app.renderer.flushSync(() => callback()())
  console.log('sync calls:', JSON.stringify(calls))
  expect(invoked).toBe(1)
  expect(calls.length).toBeGreaterThan(0)
  expect(calls[calls.length - 1]).toBe(false)
  app.unmount()
})

test('normal refresh: true then false reaches native', () => {
  const app = mount()
  const source = createListDataSource<Types>()
  source.replaceData(rows(3))
  let finish: (() => void) | undefined
  function Screen() {
    const [refreshing, setRefreshing] = useState(false)
    finish = () => setRefreshing(false)
    return <List dataSource={source} renderers={renderers} refreshControl={{ refreshing, onRefresh: () => setRefreshing(true) }} />
  }
  app.render(<Screen />)
  const { calls, callback } = instrument()
  app.renderer.flushSync(() => callback()())
  expect(calls[calls.length - 1]).toBe(true)
  app.renderer.flushSync(() => finish?.())
  console.log('normal calls:', JSON.stringify(calls))
  expect(calls[calls.length - 1]).toBe(false)
  app.unmount()
})

test('pull while already refreshing=true never sends false', () => {
  const app = mount()
  const source = createListDataSource<Types>()
  source.replaceData(rows(3))
  const onRefresh = () => {}
  app.render(<List dataSource={source} renderers={renderers} refreshControl={{ refreshing: true, onRefresh }} />)
  const { calls, callback } = instrument()
  app.renderer.flushSync(() => callback()())
  console.log('already-refreshing calls:', JSON.stringify(calls))
  expect(calls.every(v => v === true)).toBe(true)
  app.unmount()
})

test('pull outside flushSync (native-style async callback) still applies false', async () => {
  const app = mount()
  const source = createListDataSource<Types>()
  source.replaceData(rows(3))
  const onRefresh = () => {}
  app.render(<List dataSource={source} renderers={renderers} refreshControl={{ refreshing: false, onRefresh }} />)
  const { calls, callback } = instrument()
  callback()()
  await new Promise(resolve => setTimeout(resolve, 100))
  console.log('async calls:', JSON.stringify(calls))
  expect(calls).toEqual([false])
  app.unmount()
})
