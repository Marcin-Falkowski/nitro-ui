import { afterEach, beforeEach, expect, test } from 'bun:test'
import { Text, mount } from './listHarness'
import { useWindowSize } from '../src/hooks/useWindowSize'
import { resolveBreakpoint, useBreakpoint } from '../src/hooks/useBreakpoint'
import { WindowContext } from '../src/contexts/WindowContext'
import type { Window } from '../src/specs/Window.nitro'
import type { Size } from '../src/specs/Size'

class FakeWindow {
  current: Size = { width: 390, height: 844 }
  sizeReads = 0
  addCalls = 0
  removeCalls = 0
  listeners = new Set<(s: Size) => void>()
  get size(): Size {
    this.sizeReads += 1
    return { width: this.current.width, height: this.current.height }
  }
  addOnSizeChangedListener(listener: (s: Size) => void) {
    this.addCalls += 1
    this.listeners.add(listener)
    return { remove: () => { this.removeCalls += 1; this.listeners.delete(listener) } }
  }
  resize(width: number, height: number) {
    this.current = { width: width, height: height }
    for (const l of [...this.listeners]) l({ width: width, height: height })
  }
}

const nextTask = () => new Promise<void>(resolve => setTimeout(resolve, 5))
const asWindow = (w: FakeWindow) => w as unknown as Window

let errors: string[] = []
const originalError = console.error
beforeEach(() => {
  errors = []
  console.error = (...args: unknown[]) => { errors.push(args.map(String).join(' ')); originalError(...args) }
})
afterEach(() => { console.error = originalError })

test('two useWindowSize hooks share one listener, one read per task, and keep identity', async () => {
  const win = new FakeWindow()
  const app = mount()
  const seen: Size[] = []
  function A() { const s = useWindowSize(); seen.push(s); return <Text>{`${s.width}x${s.height}`}</Text> }
  function B() { const s = useWindowSize(); seen.push(s); return null }
  const tree = () => <WindowContext value={asWindow(win)}><A /><B /></WindowContext>
  app.render(tree())
  const readsInFirstTask = win.sizeReads
  await nextTask()
  console.log(`reads in first render task=${readsInFirstTask}, after effects=${win.sizeReads}, addCalls=${win.addCalls}`)
  expect(readsInFirstTask).toBe(1)
  expect(win.addCalls).toBe(1)
  expect(win.listeners.size).toBe(1)
  expect(seen.at(-1)).toEqual({ width: 390, height: 844 })

  const before = seen.length
  app.renderer.flushSync(() => win.resize(1024, 768))
  console.log(`renders after resize=${seen.length - before}`)
  expect(seen.length - before).toBe(2)
  expect(seen.at(-1)).toEqual({ width: 1024, height: 768 })
  expect(seen.at(-1)).toBe(seen.at(-2)!)
  const afterResize = seen.at(-1)!

  await nextTask()
  app.render(tree())
  expect(seen.at(-1)).toBe(afterResize)

  // Duplicate native emission of the same size should not re-render
  await nextTask()
  const before2 = seen.length
  app.renderer.flushSync(() => win.resize(1024, 768))
  expect(seen.length).toBe(before2)

  app.unmount()
  expect(win.removeCalls).toBe(1)
  expect(win.listeners.size).toBe(0)
  expect(errors.filter(e => e.includes('getSnapshot'))).toEqual([])
})

test('useBreakpoint re-renders only when crossing a threshold', async () => {
  const win = new FakeWindow()
  const app = mount()
  const bps = { sm: 0, md: 600, lg: 1024 } as const
  const log: string[] = []
  function C() { const b = useBreakpoint(bps); log.push(b); return null }
  app.render(<WindowContext value={asWindow(win)}><C /></WindowContext>)
  await nextTask()
  expect(log.at(-1)).toBe('sm')
  const step = async (w: number) => { app.renderer.flushSync(() => win.resize(w, 700)); await nextTask() }
  const base = log.length
  await step(500)
  await step(599.5)
  expect(log.length).toBe(base)
  await step(600)
  expect(log.at(-1)).toBe('md')
  expect(log.length).toBe(base + 1)
  await step(1023)
  expect(log.length).toBe(base + 1)
  await step(1024)
  expect(log.at(-1)).toBe('lg')
  await step(320)
  expect(log.at(-1)).toBe('sm')
  console.log(`breakpoint renders=${JSON.stringify(log)}`)
  expect(log.length).toBe(base + 3)
  // Inline breakpoints object each render must not loop or warn
  function D() { const b = useBreakpoint({ sm: 0, md: 600 }); log.push('D:' + b); return null }
  app.render(<WindowContext value={asWindow(win)}><D /></WindowContext>)
  await nextTask()
  app.renderer.flushSync(() => win.resize(700, 700))
  expect(log.at(-1)).toBe('D:md')
  app.unmount()
  expect(win.listeners.size).toBe(0)
  expect(errors.filter(e => e.includes('getSnapshot') || e.includes('Maximum update'))).toEqual([])
})

test('remount picks up a size changed while unsubscribed', async () => {
  const win = new FakeWindow()
  const seen: Size[] = []
  function A() { const s = useWindowSize(); seen.push(s); return null }
  const app = mount()
  app.render(<WindowContext value={asWindow(win)}><A /></WindowContext>)
  await nextTask()
  app.unmount()
  expect(win.listeners.size).toBe(0)
  win.current = { width: 800, height: 600 }
  await nextTask()
  const app2 = mount()
  app2.render(<WindowContext value={asWindow(win)}><A /></WindowContext>)
  await nextTask()
  expect(seen.at(-1)).toEqual({ width: 800, height: 600 })
  expect(win.listeners.size).toBe(1)
  app2.renderer.flushSync(() => win.resize(300, 600))
  expect(seen.at(-1)).toEqual({ width: 300, height: 600 })
  app2.unmount()
})

test('resolveBreakpoint boundaries and validation', () => {
  const bps = { lg: 1024, sm: 0, md: 600 }
  expect(resolveBreakpoint(0, bps)).toBe('sm')
  expect(resolveBreakpoint(599.99, bps)).toBe('sm')
  expect(resolveBreakpoint(600, bps)).toBe('md')
  expect(resolveBreakpoint(5000, bps)).toBe('lg')
  expect(resolveBreakpoint(300, { md: 600, lg: 1024 })).toBe('md')
  expect(() => resolveBreakpoint(10, {})).toThrow()
  expect(() => resolveBreakpoint(10, { a: -1 })).toThrow()
  expect(() => resolveBreakpoint(10, { a: Number.NaN })).toThrow()
})
