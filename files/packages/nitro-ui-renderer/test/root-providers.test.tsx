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

const errors: unknown[] = []
class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error: unknown) { errors.push(error) }
  render() { return this.state.failed ? null : this.props.children }
}

function Insets() {
  const i = useSafeAreaInsets()
  return <Text>{`${i.top},${i.right},${i.bottom},${i.left}`}</Text>
}

function quietly(fn: () => void): unknown {
  const orig = console.error
  console.error = () => {}
  try { fn(); return undefined } catch (e) { return e } finally { console.error = orig }
}
function msg(e: unknown) { return e instanceof Error ? e.message : String(e) }

test('useSafeAreaInsets without viewController reports the missing-root error', () => {
  errors.length = 0
  const app = mount()
  const thrown = quietly(() => app.render(<Boundary><Insets /></Boundary>))
  console.log('RESULT no-vc boundary errors:', JSON.stringify(errors.map(msg)), '| thrown:', msg(thrown))
  expect(errors.length).toBe(1)
  expect(msg(errors[0])).toContain('NitroUI root created by renderRoot()')
})

test('useSafeAreaInsets reads the viewController passed to RootProviders', () => {
  errors.length = 0
  const app = mount()
  let subscribed = 0
  const vc = {
    view: { safeAreaInsets: { top: 11, right: 2, bottom: 33, left: 4 } },
    addOnSafeAreaInsetsChangedListener: (_cb: () => void) => { subscribed += 1; return { remove() {} } },
  }
  const thrown = quietly(() => app.render(
    <RootProviders renderer={app.renderer} viewController={vc as never}><Boundary><Insets /></Boundary></RootProviders>,
  ))
  const out = texts(app.root)
  console.log('RESULT with-vc output:', JSON.stringify(out), 'subscribed:', subscribed, 'errors:', JSON.stringify(errors.map(msg)), 'thrown:', msg(thrown))
  expect(errors).toEqual([])
  expect(out).toEqual(['11,2,33,4'])
  expect(subscribed).toBe(1)
  app.unmount()
})

test('TextInput through RootProviders alone (PR says it throws a missing-root error)', () => {
  errors.length = 0
  inputs.length = 0
  const app = mount()
  const thrown = quietly(() => {
    app.render(<Boundary><TextInput defaultValue='hi' placeholder='p' /></Boundary>)
    app.render(<Boundary><TextInput defaultValue='hi' placeholder='p2' /></Boundary>)
  })
  console.log('RESULT textinput boundary errors:', JSON.stringify(errors.map(msg)), '| thrown:', msg(thrown), '| native inputs created:', inputs.length, '| root texts:', JSON.stringify(texts(app.root)))
  expect(errors).toEqual([])
  expect(inputs.length).toBe(1)
  expect(inputs[0]?.text).toBe('hi')
})
