import { expect, test } from 'bun:test'
import { FakeView, Text, mount, texts } from '../test/listHarness'

const { registerView, viewRegistry } = await import('../src/ViewRegistry')
const textModule: any = await import('../src/components/Text')
const textPropSetters: any = textModule.textPropSetters

test('A: built-in Text is registered with exported textPropSetters', () => {
  console.log('PRCHECK A exported=' + (textPropSetters !== undefined))
  expect(textPropSetters).toBeDefined()
  expect(Text as unknown).toBe('Text')
  expect(viewRegistry.propSetters.Text as unknown).toBe(textPropSetters)
})

test('B: custom host spreading textPropSetters applies text prop and extra setter', () => {
  expect(textPropSetters).toBeDefined()
  const tags: unknown[] = []
  const setters: any = { ...textPropSetters, customTag: (_v: unknown, value: unknown) => { tags.push(value) } }
  const CustomText: any = (registerView as any)('PrCheckTextProp', () => new FakeView('customtext'), setters)
  const app = mount()
  app.render(<CustomText customTag="a" text="Hello" />)
  const first = texts(app.root)
  app.render(<CustomText customTag="b" text="World" />)
  const second = texts(app.root)
  console.log('PRCHECK B first=' + JSON.stringify(first) + ' second=' + JSON.stringify(second) + ' tags=' + JSON.stringify(tags))
  expect(first).toContain('Hello')
  expect(second).toContain('World')
  expect(tags).toEqual(['a', 'b'])
  app.unmount()
})

test('C: custom host spreading textPropSetters renders string children', () => {
  expect(textPropSetters).toBeDefined()
  const setters: any = { ...textPropSetters }
  const CustomText: any = (registerView as any)('PrCheckTextChildren', () => new FakeView('customtext'), setters)
  const app = mount()
  let error = ''
  try {
    app.render(<CustomText>{'Hello'}</CustomText>)
  } catch (e) {
    error = String((e as Error)?.message ?? e)
  }
  console.log('PRCHECK C error=' + JSON.stringify(error.slice(0, 200)) + ' texts=' + JSON.stringify(texts(app.root)))
  expect(error).toBe('')
  expect(texts(app.root)).toContain('Hello')
  try { app.unmount() } catch {}
})
