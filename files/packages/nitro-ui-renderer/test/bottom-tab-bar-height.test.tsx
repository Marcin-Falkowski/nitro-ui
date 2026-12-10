import { expect, test } from 'bun:test'
import type { ReactNode } from 'react'
import { FakeView } from './listHarness'
import type { NavigationTabs } from '../../nitro-ui-navigation/src/specs/NavigationTabs.nitro'
import { BottomTabsContext, useBottomTabBarHeight } from '../../nitro-ui-navigation/src/useBottomTabBarHeight'

const { createNitroRenderer } = await import('../src/NitroRendererHostConfig')

class FakeTabs {
  tabBarHeight = 0
  readonly listeners = new Set<(height: number) => void>()
  subscribeCount = 0
  removeCount = 0
  addOnTabBarHeightChangedListener(listener: (height: number) => void) {
    this.subscribeCount += 1
    this.listeners.add(listener)
    return { remove: () => { this.removeCount += 1; this.listeners.delete(listener) } }
  }
  /** Mirrors native: update the property, then call listeners. */
  report(height: number) {
    this.tabBarHeight = height
    for (const listener of [...this.listeners]) listener(height)
  }
}
const asTabs = (tabs: FakeTabs) => tabs as unknown as NavigationTabs

function mountProbe() {
  const root = new FakeView('root')
  const r = createNitroRenderer(root)
  const errors: unknown[] = []
  const record = (error: unknown) => { errors.push(error) }
  const rec = r.reconciler
  const fiber = rec.createContainer({ rootView: root }, 1, null, false, false, 'test', record, record, record, () => {}, null)
  const settle = () => { rec.flushSyncWork(); rec.flushPassiveEffects() }
  return {
    errors,
    render(node: ReactNode) { rec.updateContainerSync(node, fiber, null, null); settle() },
    act(fn: () => void) { r.flushSync(fn); settle() },
    unmount() { rec.updateContainerSync(null, fiber, null, null); settle() },
  }
}

function Probe({ seen }: { seen: number[] }) {
  seen.push(useBottomTabBarHeight())
  return null
}
function Nested({ children }: { children: ReactNode }) { return <>{children}</> }

test('throws outside a bottom tab navigator', () => {
  const app = mountProbe()
  const seen: number[] = []
  app.render(<Probe seen={seen} />)
  console.log('outside errors:', app.errors.map(e => String(e)))
  expect(seen).toEqual([])
  expect(String(app.errors[0])).toContain('useBottomTabBarHeight must be used inside a screen of a bottom tab navigator.')
})

test('reads a height reported before mount and subscribes once', () => {
  const tabs = new FakeTabs()
  tabs.tabBarHeight = 49
  const app = mountProbe()
  const seen: number[] = []
  app.render(<BottomTabsContext.Provider value={asTabs(tabs)}><Nested><Probe seen={seen} /></Nested></BottomTabsContext.Provider>)
  console.log('mount seen:', seen, 'subscribes:', tabs.subscribeCount)
  expect(app.errors).toEqual([])
  expect(seen).toEqual([49])
  expect(tabs.subscribeCount).toBe(1)
  expect(tabs.listeners.size).toBe(1)
  app.unmount()
})

test('re-renders a nested consumer on changes only, and unsubscribes on unmount', () => {
  const tabs = new FakeTabs()
  const app = mountProbe()
  const seen: number[] = []
  app.render(<BottomTabsContext.Provider value={asTabs(tabs)}><Nested><Nested><Probe seen={seen} /></Nested></Nested></BottomTabsContext.Provider>)
  app.act(() => tabs.report(83))
  app.act(() => tabs.report(83))
  app.act(() => tabs.report(64))
  app.act(() => tabs.report(0))
  console.log('change seen:', seen)
  expect(app.errors).toEqual([])
  expect(seen).toEqual([0, 83, 64, 0])
  app.unmount()
  expect(tabs.removeCount).toBe(1)
  expect(tabs.listeners.size).toBe(0)
  app.act(() => tabs.report(120))
  expect(seen).toEqual([0, 83, 64, 0])
})

test('switching to another tabs instance moves the subscription', () => {
  const a = new FakeTabs(); a.tabBarHeight = 83
  const b = new FakeTabs(); b.tabBarHeight = 128
  const app = mountProbe()
  const seen: number[] = []
  app.render(<BottomTabsContext.Provider value={asTabs(a)}><Probe seen={seen} /></BottomTabsContext.Provider>)
  app.render(<BottomTabsContext.Provider value={asTabs(b)}><Probe seen={seen} /></BottomTabsContext.Provider>)
  console.log('switch seen:', seen, 'a.listeners', a.listeners.size, 'b.listeners', b.listeners.size)
  expect(seen[seen.length - 1]).toBe(128)
  expect(a.listeners.size).toBe(0)
  expect(b.listeners.size).toBe(1)
  app.act(() => b.report(80))
  expect(seen[seen.length - 1]).toBe(80)
  app.unmount()
  expect(b.listeners.size).toBe(0)
})
