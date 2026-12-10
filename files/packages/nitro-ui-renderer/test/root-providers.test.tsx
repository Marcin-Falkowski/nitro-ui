import { expect, mock, test } from 'bun:test'
import { Component, type ReactNode } from 'react'
import { FakeView, Text, mount, texts } from './listHarness'

class FakeTextInput extends FakeView {
  placeholder?: string
  constructor() { super('textinput') }
  setText(value: string) { this.text = value }
  addOnTextChangedListener(_cb: unknown) { return { remove() {} } }
  addOnSelectionChangedListener(_cb: unknown) { return { remove() {} } }
  setOnBeforeTextChange(_cb: unknown) {}
}
const inputs: FakeTextInput[] = []
mock.module('../src/hybrids', () => ({
  Application: {
    createView: () => new FakeView('view'),
    createTextInput: (_multiline: boolean) => { const v = new FakeTextInput(); inputs.push(v); return v },
  },
  Label: class extends FakeView { constructor() { super('text') } },
}))
const { RootProviders } = await import('../src/testing')
const { useSafeAreaInsets } = await import('../src/hooks/useSafeAreaInsets')
const { TextInput } = await import('../src/components/TextInput/TextInput')

let caught: unknown
class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error: unknown) { caught = error }
  render() { return this.state.failed ? null : this.props.children }
}

function Insets() {
  const i = useSafeAreaInsets()
  return <Text>{`${i.top},${i.right},${i.bottom},${i.left}`}</Text>
}

test('useSafeAreaInsets without viewController throws the missing-root error', () => {
  caught = undefined
  const app = mount()
  const origError = console.error
  console.error = () => {}
  try { app.render(<Boundary><Insets /></Boundary>) } finally { console.error = origError }
  console.log('no-vc error:', caught instanceof Error ? caught.message : String(caught))
  expect(caught).toBeInstanceOf(Error)
  expect((caught as Error).message).toContain('NitroUI root created by renderRoot()')
  app.unmount()
})

test('useSafeAreaInsets reads the viewController passed to RootProviders', () => {
  const harness = mount()
  const root = new FakeView('root')
  let subscribed = 0
  const vc = {
    view: { safeAreaInsets: { top: 11, right: 2, bottom: 33, left: 4 } },
    addOnSafeAreaInsetsChangedListener: (_cb: () => void) => { subscribed += 1; return { remove() {} } },
  }
  // Render through RootProviders with a viewController using the harness reconciler path.
  caught = undefined
  harness.render(
    <RootProviders renderer={harness.renderer} viewController={vc as never}>
      <Boundary><Insets /></Boundary>
    </RootProviders>,
  )
  const out = texts(harness.root)
  console.log('with-vc output:', JSON.stringify(out), 'subscribed:', subscribed, 'caught:', String(caught))
  expect(caught).toBeUndefined()
  expect(out).toEqual(['11,2,33,4'])
  expect(subscribed).toBe(1)
  void root
  harness.unmount()
})

test('PR claim: TextInput through RootProviders alone throws its missing-root error', () => {
  caught = undefined
  inputs.length = 0
  const app = mount()
  const origError = console.error
  console.error = () => {}
  try { app.render(<Boundary><TextInput defaultValue='hi' placeholder='p' /></Boundary>) } finally { console.error = origError }
  console.log('textinput caught:', caught instanceof Error ? caught.message : String(caught), '| native inputs created:', inputs.length, '| root texts:', JSON.stringify(texts(app.root)))
  expect(caught).toBeInstanceOf(Error)
  app.unmount()
})
