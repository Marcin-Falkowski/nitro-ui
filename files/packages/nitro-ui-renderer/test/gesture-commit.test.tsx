import { expect, test } from 'bun:test'
import { Suspense, startTransition, use, useState } from 'react'
import { FakeView, created, mount } from './listHarness'
const { View } = await import('../src/components/View')

type Call = { view: FakeView; value: unknown }
const calls: Call[] = []
;(FakeView.prototype as unknown as { setGestureRecognizers: (value?: unknown) => void }).setGestureRecognizers = function (this: FakeView, value?: unknown) {
  calls.push({ view: this, value: value })
}

const tick = () => new Promise(resolve => setTimeout(resolve, 20))
async function settle() { for (let i = 0; i < 10; i++) await tick() }

test('a suspended transition does not attach recognizers to its discarded view', async () => {
  const app = mount()
  const recognizers = [{ name: 'tap' }] as never
  let resolve!: () => void
  const pending = new Promise<void>(r => { resolve = r })
  function Suspender() { use(pending); return null }
  let setStep!: (n: number) => void
  function App() {
    const [step, s] = useState(0)
    setStep = s
    return (
      <Suspense fallback={null}>
        <View key={step === 0 ? 'a' : 'b'} gestureRecognizers={recognizers} />
        {step === 1 ? <Suspender /> : null}
      </Suspense>
    )
  }
  app.render(<App />)
  await settle()
  const views = () => created.filter(v => v.kind === 'view')
  const a = views()[0]!
  const label = (v: FakeView) => (v === a ? 'A' : v.kind + '#' + v.layoutNodePtr)
  const describe = () => calls.map(c => [label(c.view), c.value === recognizers ? 'R' : String(c.value)])
  console.log('initial calls', JSON.stringify(describe()))
  expect(describe()).toEqual([['A', 'R']])
  calls.length = 0

  startTransition(() => setStep(1))
  await settle()
  const b = views().find(v => v !== a)
  console.log('created B during suspended render:', b !== undefined, 'A mounted:', a.parent === app.root)
  console.log('calls during suspended transition', JSON.stringify(describe()))
  expect(b).toBeDefined()
  expect(a.parent).toBe(app.root)
  expect(describe().filter(c => c[0] !== 'A')).toEqual([])

  calls.length = 0
  resolve()
  await settle()
  console.log('calls after commit', JSON.stringify(describe()), 'B mounted:', b!.parent === app.root)
  expect(b!.parent).toBe(app.root)
  expect(calls.filter(c => c.view === b).map(c => c.value === recognizers)).toEqual([true])
  app.unmount()
})
