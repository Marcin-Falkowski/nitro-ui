import { expect, test } from 'bun:test'
import * as React from 'react'
import { useState } from 'react'
import { FakeView, created, mount } from './listHarness'
const { View } = await import('../src/components/View')

const Activity = (React as unknown as { Activity?: React.ComponentType<{ mode: 'hidden' | 'visible'; children?: React.ReactNode }> }).Activity
type Call = { view: FakeView; value: unknown }
const calls: Call[] = []
;(FakeView.prototype as unknown as { setGestureRecognizers: (value?: unknown) => void }).setGestureRecognizers = function (this: FakeView, value?: unknown) {
  calls.push({ view: this, value: value })
}
const tick = () => new Promise(resolve => setTimeout(resolve, 20))
async function settle() { for (let i = 0; i < 10; i++) await tick() }

test('view first mounted in hidden Activity gets recognizers once visible', async () => {
  console.log('Activity export present:', Activity !== undefined)
  expect(Activity).toBeDefined()
  const A = Activity!
  const app = mount()
  const recognizers = [{ name: 'tap' }] as never
  let setVisible!: (v: boolean) => void
  function App() {
    const [visible, s] = useState(false)
    setVisible = s
    return (
      <A mode={visible ? 'visible' : 'hidden'}>
        <View gestureRecognizers={recognizers} />
      </A>
    )
  }
  app.render(<App />)
  await settle()
  const views = () => created.filter(v => v.kind === 'view')
  const label = (v: FakeView) => v.kind + '#' + v.layoutNodePtr
  const describe = () => calls.map(c => [label(c.view), c.value === recognizers ? 'R' : String(c.value)])
  console.log('views after hidden mount:', views().map(label), 'calls:', JSON.stringify(describe()))
  expect(views().length).toBeGreaterThan(0)

  setVisible(true)
  await settle()
  const mounted = views().filter(v => v.parent === app.root)
  console.log('mounted after reveal:', mounted.map(label), 'calls:', JSON.stringify(describe()))
  expect(mounted.length).toBe(1)
  const v = mounted[0]!
  const own = calls.filter(c => c.view === v)
  expect(own.length).toBeGreaterThan(0)
  expect(own[own.length - 1]!.value === recognizers).toBe(true)
  app.unmount()
})
