import { expect, test } from 'bun:test'
import { FakeView, Text, mount, texts } from '../test/listHarness'

const { registerView, viewRegistry } = await import('../src/ViewRegistry')
const textModule: any = await import('../src/components/Text')
const textPropSetters: any = textModule.textPropSetters

test('built-in Text is registered with the exported textPropSetters object', () => {
  console.log('PRCHECK exported=' + (textPropSetters !== undefined))
  expect(textPropSetters).toBeDefined()
  expect(Text as unknown).toBe('Text')
  expect(viewRegistry.propSetters.Text as unknown).toBe(textPropSetters)
  expect(typeof textPropSetters.children).toBe('function')
  expect(typeof textPropSetters.style).toBe('function')
})

test('custom host spreading textPropSetters renders children text and runs its extra setter', () => {
  expect(textPropSetters).toBeDefined()
  const tags: unknown[] = []
  const setters: any = {
    ...textPropSetters,
    customTag: (_view: unknown, value: unknown) => { tags.push(value) },
  }
  const CustomText: any = (registerView as any)('PrCheckCustomText', () => new FakeView('customtext'), setters)
  const app = mount()
  app.render(<CustomText customTag="a" numberOfLines={2}>{'Hello'}</CustomText>)
  const rendered = texts(app.root)
  console.log('PRCHECK texts=' + JSON.stringify(rendered) + ' tags=' + JSON.stringify(tags))
  expect(rendered).toContain('Hello')
  expect(tags).toEqual(['a'])
  app.render(<CustomText customTag="b">{'World'}</CustomText>)
  const updated = texts(app.root)
  console.log('PRCHECK updated=' + JSON.stringify(updated) + ' tags=' + JSON.stringify(tags))
  expect(updated).toContain('World')
  expect(tags).toEqual(['a', 'b'])
  app.unmount()
})
