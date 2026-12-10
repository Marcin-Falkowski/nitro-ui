import { expect, mock, test } from 'bun:test'

mock.module('nitro-ui-swiftui', () => ({ createSwiftUITree: (element: unknown) => element }))
;(globalThis as any).__DEV__ = false

const { encodeAction, decodeAction, decodeActionEvent } = await import('../src/actions')
const { defineWidget } = await import('../src/defineWidget')

test('encodeAction/decodeAction round-trips name and payload', () => {
  expect(decodeAction(encodeAction('complete', 'todo-1'))).toEqual({ name: 'complete', payload: 'todo-1' })
  expect(decodeAction(encodeAction('refresh', undefined))).toEqual({ name: 'refresh', payload: undefined })
  expect(decodeAction(encodeAction('obj', { id: 3, tags: ['a'] }))).toEqual({ name: 'obj', payload: { id: 3, tags: ['a'] } })
  expect(() => encodeAction('big', 'x'.repeat(5000))).toThrow()
})

test('decodeActionEvent reads the JSON Swift records', () => {
  const action = encodeAction('complete', 'todo-1')
  const toggled = decodeActionEvent(JSON.stringify({ kind: 'todos', action, value: true }))
  expect(toggled).toEqual({ kind: 'todos', name: 'complete', payload: 'todo-1', value: true })
  const pressed = decodeActionEvent(JSON.stringify({ kind: 'agenda', action: encodeAction('nextFocus', undefined), value: null }))
  expect(pressed).toEqual({ kind: 'agenda', name: 'nextFocus', payload: undefined, value: undefined })
  expect(decodeActionEvent('not json')).toBeUndefined()
  expect(decodeActionEvent(JSON.stringify({ kind: 'x', action: '{}' }))).toBeUndefined()
})

test('defineWidget.perform runs the named handler with payload and value', async () => {
  const calls: unknown[] = []
  const widget = defineWidget<null>({
    kind: 'todos',
    displayName: 'Todos',
    description: 'Todos',
    families: ['small'],
    placeholder: null,
    timeline: () => ({ entries: [], refresh: 'never' }),
    render: () => ({}) as any,
    actions: {
      complete(event) { calls.push(['complete', event.payload, event.value]) },
      async refresh(event) { await Promise.resolve(); calls.push(['refresh', event.payload, event.value]) },
    },
  } as any)
  await widget.perform(encodeAction('complete', 'todo-1'), false)
  await widget.perform(encodeAction('refresh', undefined), undefined)
  await widget.perform(encodeAction('missing', 1), undefined)
  expect(calls).toEqual([['complete', 'todo-1', false], ['refresh', undefined, undefined]])
})
