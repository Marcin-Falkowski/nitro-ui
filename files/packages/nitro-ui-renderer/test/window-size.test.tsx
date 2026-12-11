import { expect, test } from 'bun:test'
import { mount } from './listHarness'
import { WindowContext } from '../src/contexts/WindowContext'
import { useWindowSize } from '../src/hooks/useWindowSize'
import { useBreakpoint, resolveBreakpoint } from '../src/hooks/useBreakpoint'
import type { Size } from '../src/specs/Size'
import type { Window } from '../src/specs/Window.nitro'

class FakeWindow {
  current: Size = { width: 390, height: 844 }
  sizeReads = 0
  addCalls = 0
  removeCalls = 0
  listeners = new Set<(size: Size) => void>()
  get size(): Size {
    this.sizeReads += 1
    return { width: this.current.width, height: this.current.height }
  }
  addOnSizeChangedListener(listener: (size: Size) => void) {
    this.addCalls += 1
    this.listeners.add(listener)
    return { remove: () => { this.removeCalls += 1; this.listeners.delete(listener) } }
  }
  /** Changes the native size without notifying (like a resize while nobody listens). */
  setSilently(width: number, height: number) { this.current = { width: width, height: height } }
  resize(width: number, height: number) {
    this.current = { width: width, height: height }
    for (const listener of [...this.listeners]) listener({ width: width, height: height })
  }
  asWindow(): Window { return this as unknown as Window }
}

const settle = () => new Promise<void>(resolve => setTimeout(resolve, 10))
const BP = { sm: 0, md: 600, lg: 1024 } as const

test('useWindowSize: shared listener, one read per task, identity, equal-size emit, cleanup', async () => {
  const win = new FakeWindow()
  const app = mount()
  const seenA: Size[] = []
  const seenB: Size[] = []
  function A() { const s = useWindowSize(); seenA.push(s); return null }
  function B() { const s = useWindowSize(); seenB.push(s); return null }
  app.render(<WindowContext value={win.asWindow()}><A /><B /></WindowContext>)
  const readsInFirstTask = win.sizeReads
  await settle()
  console.log('reads in first task:', readsInFirstTask, 'addCalls:', win.addCalls, 'listeners:', win.listeners.size)
  expect(readsInFirstTask).toBe(1)
  expect(win.addCalls).toBe(1)
  expect(win.listeners.size).toBe(1)
  expect(seenA.at(-1)).toEqual({ width: 390, height: 844 })
  expect(seenB.at(-1)).toBe(seenA.at(-1)!)

  const before = seenA.length
  app.renderer.flushSync(() => win.resize(390, 844))
  expect(seenA.length).toBe(before)

  app.renderer.flushSync(() => win.resize(844, 390))
  expect(seenA.at(-1)).toEqual({ width: 844, height: 390 })
  expect(seenB.at(-1)).toBe(seenA.at(-1)!)

  // Dropping one consumer keeps the native listener.
  app.render(<WindowContext value={win.asWindow()}><A /></WindowContext>)
  await settle()
  expect(win.listeners.size).toBe(1)
  expect(win.removeCalls).toBe(0)
  app.renderer.flushSync(() => win.resize(1000, 700))
  expect(seenA.at(-1)).toEqual({ width: 1000, height: 700 })

  app.unmount()
  await settle()
  expect(win.listeners.size).toBe(0)
  expect(win.removeCalls).toBe(1)
})

test('useBreakpoint re-renders only when crossing thresholds', async () => {
  const win = new FakeWindow()
  const app = mount()
  const renders: string[] = []
  function P() { const b = useBreakpoint(BP); renders.push(b); return null }
  app.render(<WindowContext value={win.asWindow()}><P /></WindowContext>)
  await settle()
  expect(renders.at(-1)).toBe('sm')
  let n = renders.length
  app.renderer.flushSync(() => win.resize(500, 800))
  expect(renders.length).toBe(n)
  app.renderer.flushSync(() => win.resize(600, 800))
  expect(renders.at(-1)).toBe('md')
  n = renders.length
  app.renderer.flushSync(() => win.resize(1023.5, 800))
  expect(renders.length).toBe(n)
  app.renderer.flushSync(() => win.resize(1024, 800))
  expect(renders.at(-1)).toBe('lg')
  app.renderer.flushSync(() => win.resize(320, 800))
  expect(renders.at(-1)).toBe('sm')
  console.log('breakpoint renders:', renders.join(','))
  app.unmount()
  await settle()
  expect(win.listeners.size).toBe(0)
})

test('useBreakpoint with inline unsorted breakpoints object across parent re-renders', async () => {
  const win = new FakeWindow()
  win.setSilently(700, 900)
  const app = mount()
  const renders: string[] = []
  function P({ tick }: { tick: number }) {
    const b = useBreakpoint({ lg: 1024, sm: 0, md: 600 })
    renders.push(`${tick}:${b}`)
    return null
  }
  for (let tick = 0; tick < 5; tick++) {
    app.render(<WindowContext value={win.asWindow()}><P tick={tick} /></WindowContext>)
  }
  await settle()
  expect(renders.at(-1)).toBe('4:md')
  expect(renders.length).toBeLessThan(20)
  app.renderer.flushSync(() => win.resize(1100, 900))
  expect(renders.at(-1)).toBe('4:lg')
  console.log('inline renders:', renders.join(','))
  app.unmount()
})

test('remount after an unobserved resize reads the fresh size', async () => {
  const win = new FakeWindow()
  const app = mount()
  const renders: string[] = []
  function P() { const b = useBreakpoint(BP); renders.push(b); return null }
  app.render(<WindowContext value={win.asWindow()}><P /></WindowContext>)
  await settle()
  expect(renders.at(-1)).toBe('sm')
  app.render(<WindowContext value={win.asWindow()}>{null}</WindowContext>)
  await settle()
  expect(win.listeners.size).toBe(0)
  win.setSilently(1200, 800)
  app.render(<WindowContext value={win.asWindow()}><P /></WindowContext>)
  await settle()
  expect(renders.at(-1)).toBe('lg')
  expect(win.listeners.size).toBe(1)
  expect(win.addCalls).toBe(2)
  app.renderer.flushSync(() => win.resize(400, 800))
  expect(renders.at(-1)).toBe('sm')
  app.unmount()
})

test('resize emitted in the same task as the first render is observed', async () => {
  const win = new FakeWindow()
  const app = mount()
  const seen: Size[] = []
  function A() { const s = useWindowSize(); seen.push(s); return null }
  app.render(<WindowContext value={win.asWindow()}><A /></WindowContext>)
  // No await: taskSize cache from the render is still live.
  app.renderer.flushSync(() => win.resize(700, 500))
  await settle()
  expect(seen.at(-1)).toEqual({ width: 700, height: 500 })
  app.unmount()
})

test('resolveBreakpoint edges', () => {
  expect(resolveBreakpoint(599.99, BP)).toBe('sm')
  expect(resolveBreakpoint(600, BP)).toBe('md')
  expect(resolveBreakpoint(0, BP)).toBe('sm')
  // Below the smallest min-width falls back to the smallest breakpoint.
  expect(resolveBreakpoint(300, { md: 600, lg: 1024 })).toBe('md')
  expect(() => resolveBreakpoint(100, {})).toThrow('at least one breakpoint')
  expect(() => resolveBreakpoint(100, { a: -1 })).toThrow('non-negative')
  expect(() => resolveBreakpoint(100, { a: Number.NaN })).toThrow('non-negative')
})
