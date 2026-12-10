// @ts-nocheck
import { expect, test } from 'bun:test'
import { FakeView, mount, texts } from './listHarness'

const { registerView, viewRegistry } = await import('../src/ViewRegistry')
const { textPropSetters } = await import('../src/components/Text')
const { Label } = await import('../src/hybrids')

const tagged: string[] = []
const WrapperText = registerView('WrapperText', (props) => new Label(props.iosRenderer), {
  ...textPropSetters,
  customTag: (_view, value) => { tagged.push(value) },
})

function findText(view) {
  if (view.kind === 'text') return view
  for (const child of view.children) {
    const found = findText(child)
    if (found) return found
  }
  return undefined
}

test('built-in Text is registered with the exported textPropSetters object', () => {
  console.log('RESULT exported:', typeof textPropSetters, viewRegistry.propSetters.Text === textPropSetters)
  expect(textPropSetters).toBeDefined()
  expect(viewRegistry.propSetters.Text).toBe(textPropSetters)
})

test('custom host with exported textPropSetters applies text, color and custom prop', () => {
  const app = mount()
  app.render(<WrapperText text="Hi" color="red" fontSize={20} customTag="x" />)
  const label = findText(app.root)
  console.log('RESULT text-prop:', JSON.stringify({ text: label?.text, color: label?.color, fontSize: label?.fontSize, tagged }))
  expect(label?.text).toBe('Hi')
  expect(label?.color).toBe(0xff0000ff)
  expect(label?.fontSize).toBe(20)
  expect(tagged).toEqual(['x'])
  app.unmount()
})

test('custom host with exported textPropSetters renders string children', () => {
  const app = mount()
  let error
  try {
    app.render(<WrapperText>Hello</WrapperText>)
  } catch (e) {
    error = e
  }
  console.log('RESULT children:', error ? 'THREW ' + String(error?.message ?? error).slice(0, 200) : 'texts=' + JSON.stringify(texts(app.root)))
  expect(error).toBeUndefined()
  expect(texts(app.root)).toEqual(['Hello'])
})
