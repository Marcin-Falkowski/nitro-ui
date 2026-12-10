import { expect, mock, test } from 'bun:test'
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

test('useSafeAreaInsets without viewController throws the missing-root error', () => {
  const app = mount()
  const caught = quietly(() => app.render(<Insets />))
  console.log('RESULT no-vc error:', msg(caught))
  expect(caught).toBeInstanceOf(Error)
  expect((caught as Error).message).toContain('NitroUI root created by renderRoot()')
})

test('useSafeAreaInsets reads the viewController passed to RootProviders', () => {
  const app = mount()
  let subscribed = 0
  const vc = {
    view: { safeAreaInsets: { top: 11, right: 2, bottom: 33, left: 4 } },
    addOnSafeAreaInsetsChangedListener: (_cb: () => void) => { subscribed += 1; return { remove() {} } },
  }
  const caught = quietly(() => app.render(
    <RootProviders renderer={app.renderer} viewController={vc as never}><Insets /></RootProviders>,
  ))
  const out = texts(app.root)
  console.log('RESULT with-vc output:', JSON.stringify(out), 'subscribed:', subscribed, 'caught:', msg(caught))
  expect(caught).toBeUndefined()
  expect(out).toEqual(['11,2,33,4'])
  expect(subscribed).toBe(1)
  app.unmount()
})

test('TextInput through RootProviders alone (PR says it throws a missing-root error)', () => {
  inputs.length = 0
  const app = mount()
  const caught = quietly(() => app.render(<TextInput defaultValue='hi' placeholder='p' />))
  console.log('RESULT textinput caught:', msg(caught), '| native inputs created:', inputs.length, '| placeholder:', inputs[0]?.placeholder, '| root texts:', JSON.stringify(texts(app.root)))
  expect(caught).toBeUndefined()
  expect(inputs.length).toBe(1)
  expect(inputs[0]?.text).toBe('hi')
})
