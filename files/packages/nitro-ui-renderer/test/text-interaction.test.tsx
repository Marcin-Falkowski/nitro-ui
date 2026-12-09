import { expect, test } from 'bun:test'
import { Text, created, mount } from './listHarness'

function g(): any[] { return [{ id: Math.random() }] }
function label() {
  const l = created.find(v => v.kind === 'text')
  if (l === undefined) throw new Error('no label')
  return l
}

test('mount disabled before gestures', () => {
  const app = mount()
  app.render(<Text isUserInteractionEnabled={false} gestureRecognizers={g()}>x</Text>)
  expect(label().isUserInteractionEnabled).toBe(false)
  app.unmount()
})

test('mount gestures before disabled', () => {
  const app = mount()
  app.render(<Text gestureRecognizers={g()} isUserInteractionEnabled={false}>x</Text>)
  expect(label().isUserInteractionEnabled).toBe(false)
  app.unmount()
})

test('replace recognizers while disabled', () => {
  const app = mount()
  app.render(<Text gestureRecognizers={g()} isUserInteractionEnabled={false}>x</Text>)
  app.render(<Text gestureRecognizers={g()} isUserInteractionEnabled={false}>x</Text>)
  expect(label().isUserInteractionEnabled).toBe(false)
  app.unmount()
})

test('re-enable after disabled', () => {
  const app = mount()
  const gs = g()
  app.render(<Text isUserInteractionEnabled={false} gestureRecognizers={gs}>x</Text>)
  app.render(<Text isUserInteractionEnabled={true} gestureRecognizers={gs}>x</Text>)
  expect(label().isUserInteractionEnabled).toBe(true)
  app.unmount()
})

test('gestures only, then removed', () => {
  const app = mount()
  app.render(<Text gestureRecognizers={g()}>x</Text>)
  expect(label().isUserInteractionEnabled).toBe(true)
  app.render(<Text>x</Text>)
  expect(label().isUserInteractionEnabled).toBe(false)
  app.unmount()
})

test('explicit true then remove gestures', () => {
  const app = mount()
  app.render(<Text isUserInteractionEnabled={true} gestureRecognizers={g()}>x</Text>)
  app.render(<Text isUserInteractionEnabled={true}>x</Text>)
  expect(label().isUserInteractionEnabled).toBe(true)
  app.unmount()
})

test('remove explicit false, keep gestures', () => {
  const app = mount()
  const gs = g()
  app.render(<Text isUserInteractionEnabled={false} gestureRecognizers={gs}>x</Text>)
  app.render(<Text gestureRecognizers={gs}>x</Text>)
  expect(label().isUserInteractionEnabled).toBe(true)
  app.unmount()
})

test('explicit undefined with gestures falls back to gestures', () => {
  const app = mount()
  const gs = g()
  app.render(<Text isUserInteractionEnabled={false} gestureRecognizers={gs}>x</Text>)
  app.render(<Text isUserInteractionEnabled={undefined} gestureRecognizers={gs}>x</Text>)
  expect(label().isUserInteractionEnabled).toBe(true)
  app.unmount()
})

test('remove both props resets to false', () => {
  const app = mount()
  app.render(<Text isUserInteractionEnabled={true} gestureRecognizers={g()}>x</Text>)
  app.render(<Text>x</Text>)
  expect(label().isUserInteractionEnabled).toBe(false)
  app.unmount()
})

test('disabled Text without gestures stays disabled after gestures are added', () => {
  const app = mount()
  app.render(<Text isUserInteractionEnabled={false}>x</Text>)
  expect(label().isUserInteractionEnabled).toBe(false)
  app.render(<Text isUserInteractionEnabled={false} gestureRecognizers={g()}>x</Text>)
  expect(label().isUserInteractionEnabled).toBe(false)
  app.unmount()
})
