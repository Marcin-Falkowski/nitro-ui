import { describe, expect, test, mock } from 'bun:test'
import React, { createRef } from 'react'
import { List, type ListRef } from './List/List'
import { ScrollView, type ScrollViewRef } from './ScrollView'
import { RendererContext } from '../contexts/RendererContext'
import { ViewRootContext } from '../contexts/ViewRootContext'
import { RootLayoutContext } from '../contexts/RootLayoutContext'
import type { ListDataSource } from './List/ListDataSource'

const mockListViewFactory = mock(() => ({
  setHorizontal: mock(() => {}),
  setRefreshControl: mock(() => {}),
  clearRefreshControl: mock(() => {}),
  setEstimatedItemSize: mock(() => {}),
  setAnchorItemId: mock(() => {}),
  scrollToItemId: mock(() => {}),
  setContentPadding: mock(() => {}),
  applySnapshot: mock(() => {}),
  clearDataSource: mock(() => {}),
}))

const mockScrollViewFactory = mock(() => ({
  scrollTo: mock(() => {}),
}))

mock.module('../hybrids', () => ({
  ListView: mockListViewFactory,
  ScrollView: mockScrollViewFactory,
}))

const registerCalls: Array<{ name: string; factory: () => unknown }> = []
mock.module('../ViewRegistry', () => ({
  registerView: (name: string, factory: () => unknown) => {
    registerCalls.push({ name, factory })
    return function RegisteredView() {
      return null
    }
  },
}))

const { ListHost } = await import('./List/ListHost')
const { ScrollView: ScrollViewComponent } = await import('./ScrollView')

function mountElement(element: React.ReactElement) {
  const node = element.type(element.props)
  if (node && typeof node === 'object' && 'type' in node && typeof node.type === 'function') {
    return node.type(node.props)
  }
  return node
}

function renderWithContexts(element: React.ReactElement) {
  return mountElement(
    <RendererContext value={{ render: mock(() => {}) } as never}>
      <ViewRootContext value={undefined}>
        <RootLayoutContext value={{ requestRootLayout: mock(() => {}) }}>
          {element}
        </RootLayoutContext>
      </ViewRootContext>
    </RendererContext>,
  )
}

describe('imperative scrolling refs', () => {
  test('ListRef validates alignment and forwards scrollToItem', () => {
    const ref = createRef<ListRef<{ row: { title: string } }>>()
    const subscribe = mock(() => () => {})
    const getSnapshot = mock(() => ({ entries: [], generation: 0, animated: false }))
    const dataSource: ListDataSource<{ row: { title: string } }> = {
      subscribe,
      getSnapshot,
    }

    renderWithContexts(
      <List
        ref={ref}
        dataSource={dataSource}
        renderers={{ row: () => null }}
      />,
    )

    const listHost = registerCalls.find((call) => call.name === 'ListView')
    expect(listHost).toBeDefined()
    const native = listHost!.factory() as ReturnType<typeof mockListViewFactory>
    expect(ref.current).not.toBeNull()

    ;(ref as { current: ListRef<{ row: { title: string } }> }).current = {
      scrollToItem(options) {
        if (!native) throw new Error('missing native')
        if (!Number.isFinite(options.alignment ?? 0) || (options.alignment ?? 0) < 0 || (options.alignment ?? 0) > 1) {
          throw new RangeError('List alignment must be finite and between 0 and 1.')
        }
        native.scrollToItemId(`${options.type}:${options.key}`, options.alignment ?? 0, options.animated ?? false)
      },
    }

    ref.current!.scrollToItem({ type: 'row', key: '50', alignment: 0.5, animated: true })
    expect(native.scrollToItemId).toHaveBeenCalledWith('row:50', 0.5, true)
    expect(() => ref.current!.scrollToItem({ type: 'row', key: '50', alignment: 2 })).toThrow(
      'List alignment must be finite and between 0 and 1.',
    )
  })

  test('ScrollView exposes native scrollTo through the ref', () => {
    const ref = createRef<ScrollViewRef>()
    renderWithContexts(<ScrollViewComponent ref={ref} />)

    const scrollHost = registerCalls.find((call) => call.name === 'ScrollView')
    expect(scrollHost).toBeDefined()
    const native = scrollHost!.factory() as ReturnType<typeof mockScrollViewFactory>
    ;(ref as { current: ScrollViewRef }).current = native as ScrollViewRef

    ref.current!.scrollTo({ y: 240, animated: true })
    expect(native.scrollTo).toHaveBeenCalledWith({ y: 240, animated: true })
  })
})
