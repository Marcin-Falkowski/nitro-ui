import { expect, test } from 'bun:test'
import { useLayoutEffect, type ReactNode } from 'react'
import { FakeView } from './listHarness'

const { createNitroRenderer } = await import('../src/NitroRendererHostConfig')
const { RootProviders } = await import('../src/testing')
const { useWindowSize } = await import('../src/hooks/useWindowSize')
const { useBreakpoint } = await import('../src/hooks/useBreakpoint')

type Size = { width: number; height: number }

class FakeWindow {
  width = 320
  height = 640
  sizeReads = 0
  addCalls = 0
  removeCalls = 0
  listeners = new Set<(s: Size) => void>()
  get size(): Size {
    this.sizeReads += 1
    return { width: this.width, height: this.height }
  }
  addOnSizeChangedListener(listener: (s: Size) => void) {
    this.addCalls += 1
    this.listeners.add(listener)
    return { remove: () => { this.removeCalls += 1; this.listeners.delete(listener) } }
  }
  resize(width: number, height: number) {
    this.width = width
    this.height = height
    for (const l of [...this.listeners]) l({ width: width, height: height })
  }
}

function mount(win?: FakeWindow) {
  const root = new FakeView('root')
  const nitro = createNitroRenderer(root)
  const renderer = { flushSync: nitro.flushSync, createPortal: nitro.createPortal }
  const reconciler = nitro.reconciler
  const errors: unknown[] = []
  const collect = (e: unknown) => { errors.push(e) }
  const fiber = reconciler.createContainer({ rootView: root } as any, 1, null, false, false, 'test', collect, collect, collect, () => {}, null)
  const flush = () => {
    reconciler.flushSyncWork()
    reconciler.flushPassiveEffects()
    reconciler.flushSyncWork()
    reconciler.flushPassiveEffects()
  }
  return {
    errors: errors,
    render(content: ReactNode) {
      const element = <RootProviders renderer={renderer} window={win as any}>{content}</RootProviders>
      try {
        reconciler.updateContainerSync(element, fiber, null, null)
        flush()
      } catch (e) {
        errors.push(e)
      }
    },
    resize(width: number, height: number) {
      nitro.flushSync(() => win!.resize(width, height))
      flush()
    },
    unmount() {
      reconciler.updateContainerSync(null, fiber, null, null)
      flush()
    },
  }
}

const BP = { sm: 0, md: 600, lg: 1024 } as const

test('useWindowSize follows resizes and keeps identity for unchanged size', () => {
  const win = new FakeWindow()
  const app = mount(win)
  const seen: Size[] = []
  function Probe() { const s = useWindowSize(); seen.push(s); return null }
  app.render(<Probe />)
  expect(app.errors).toEqual([])
  expect(seen.at(-1)).toEqual({ width: 320, height: 640 })
  expect(win.addCalls).toBe(1)
  app.resize(800, 640)
  expect(seen.at(-1)).toEqual({ width: 800, height: 640 })
  app.resize(800, 500)
  expect(seen.at(-1)).toEqual({ width: 800, height: 500 })
  const count = seen.length
  app.resize(800, 500)
  expect(seen.length).toBe(count)
  app.unmount()
  expect(win.listeners.size).toBe(0)
  expect(win.removeCalls).toBe(1)
})

test('useBreakpoint re-renders only when crossing a threshold', () => {
  const win = new FakeWindow()
  const app = mount(win)
  const names: string[] = []
  function B() { names.push(useBreakpoint(BP)); return null }
  app.render(<B />)
  expect(names).toEqual(['sm'])
  app.resize(400, 640)
  app.resize(599.5, 640)
  expect(names).toEqual(['sm'])
  app.resize(600, 640)
  expect(names).toEqual(['sm', 'md'])
  app.resize(1023, 640)
  expect(names).toEqual(['sm', 'md'])
  app.resize(1024, 640)
  app.resize(2000, 900)
  expect(names).toEqual(['sm', 'md', 'lg'])
  app.resize(0, 0)
  expect(names).toEqual(['sm', 'md', 'lg', 'sm'])
  app.unmount()
  expect(win.listeners.size).toBe(0)
})

test('multiple hooks share one native listener', () => {
  const win = new FakeWindow()
  const app = mount(win)
  function P() { useWindowSize(); return null }
  function B() { useBreakpoint(BP); return null }
  app.render(<><P /><P /><B /><B /></>)
  expect(app.errors).toEqual([])
  expect(win.addCalls).toBe(1)
  expect(win.listeners.size).toBe(1)
  app.unmount()
  expect(win.removeCalls).toBe(1)
  expect(win.listeners.size).toBe(0)
})

test('resize between render and subscribe (no event) is picked up', () => {
  const win = new FakeWindow()
  const app = mount(win)
  const names: string[] = []
  function B() { names.push(useBreakpoint(BP)); return null }
  function Mutator() { useLayoutEffect(() => { win.width = 900 }, []); return null }
  app.render(<><B /><Mutator /></>)
  expect(app.errors).toEqual([])
  expect(names.at(-1)).toBe('md')
  app.unmount()
})

test('remount in same task after unsubscribed size change sees fresh size', () => {
  const win = new FakeWindow()
  const app = mount(win)
  const names: string[] = []
  function B() { names.push(useBreakpoint(BP)); return null }
  app.render(<B />)
  expect(names).toEqual(['sm'])
  app.render(null)
  expect(win.listeners.size).toBe(0)
  win.width = 1100
  app.render(<B />)
  expect(names.at(-1)).toBe('lg')
  app.unmount()
})

test('missing window throws a clear error', () => {
  const app = mount(undefined)
  function P() { useWindowSize(); return null }
  app.render(<P />)
  const messages = app.errors.map(e => String((e as Error)?.message ?? e))
  expect(messages.some(m => m.includes('must be used inside a NitroUI window root'))).toBe(true)
})

test('__DEV__ validation of breakpoint maps', () => {
  const cases: [Record<string, number>, string][] = [
    [{ md: 600 }, '0-width base breakpoint'],
    [{ sm: 0, md: -1 }, 'non-negative finite'],
    [{ sm: 0, md: Number.NaN }, 'non-negative finite'],
    [{}, 'at least one breakpoint'],
  ]
  for (const [map, expected] of cases) {
    const win = new FakeWindow()
    const app = mount(win)
    function B() { useBreakpoint(map as any); return null }
    app.render(<B />)
    const messages = app.errors.map(e => String((e as Error)?.message ?? e))
    expect(messages.some(m => m.includes(expected))).toBe(true)
  }
})
