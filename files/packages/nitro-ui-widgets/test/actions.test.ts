import { expect, test } from 'bun:test'
import { decodeAction, decodeActionEvent, encodeAction } from '../src/actions'
import { Button, Toggle, Text } from '../src/components'
import { defineWidget } from '../src/defineWidget'
import { Widgets } from '../src/index'

const g = globalThis as any

test('Button and Toggle nodes carry the encoded action', () => {
  const b: any = Button({ action: 'complete', payload: { id: 7 }, children: Text({ children: 'x' }) })
  expect(b.node.control).toBe('button')
  expect(decodeAction(b.node.action)).toEqual({ name: 'complete', payload: { id: 7 } })
  expect(b.children.length).toBe(1)
  const t: any = Toggle({ action: 'done', payload: 'a', isOn: true })
  expect(t.node.control).toBe('toggle')
  expect(t.node.isOn).toBe(true)
  expect(decodeAction(t.node.action)).toEqual({ name: 'done', payload: 'a' })
  const none: any = Button({ action: 'refresh' })
  expect(decodeAction(none.node.action)).toEqual({ name: 'refresh', payload: undefined })
})

test('falsy payloads survive the round trip', () => {
  expect(decodeAction(encodeAction('n', 0)).payload).toBe(0)
  expect(decodeAction(encodeAction('n', false)).payload).toBe(false)
  expect(decodeAction(encodeAction('n', '')).payload).toBe('')
})

test('large payload is rejected', () => {
  expect(() => encodeAction('big', 'x'.repeat(5000))).toThrow()
})

test('perform routes to the handler with payload and value; unknown actions resolve', async () => {
  const calls: unknown[] = []
  const widget = defineWidget<{ n: number }>({
    kind: 'todos', displayName: 'T', description: 'd', families: ['small'], placeholder: { n: 0 },
    timeline: () => ({ entries: [], refresh: 'never' }),
    render: () => Text({ children: 'x' }) as any,
    actions: { complete(event) { calls.push(event) } },
  } as any)
  const toggle: any = Toggle({ action: 'complete', payload: 'id1', isOn: false })
  await widget.perform(toggle.node.action, true)
  const button: any = Button({ action: 'complete' })
  await widget.perform(button.node.action, undefined)
  expect(calls).toEqual([{ payload: 'id1', value: true }, { payload: undefined, value: undefined }])
  await expect(widget.perform(encodeAction('missing', 1), undefined)).resolves.toBeUndefined()
})

test('perform propagates handler failure', async () => {
  const widget = defineWidget<{ n: number }>({
    kind: 'k', displayName: 'T', description: 'd', families: ['small'], placeholder: { n: 0 },
    timeline: () => ({ entries: [], refresh: 'never' }), render: () => Text({ children: 'x' }) as any,
    actions: { boom() { throw new Error('boom') } },
  } as any)
  await expect(widget.perform(encodeAction('boom', null), undefined)).rejects.toThrow('boom')
})

test('decodes the event JSON Swift records', () => {
  const action = encodeAction('complete', { id: 3 })
  // Matches WidgetActionEvents.record: ["kind", "action", "value": NSNull or Bool]
  expect(decodeActionEvent(JSON.stringify({ kind: 'todos', action, value: null }))).toEqual({ kind: 'todos', name: 'complete', payload: { id: 3 }, value: undefined })
  expect(decodeActionEvent(JSON.stringify({ kind: 'todos', action, value: false }))?.value).toBe(false)
  expect(decodeActionEvent('not json')).toBeUndefined()
  expect(decodeActionEvent(JSON.stringify({ kind: 'todos', action: '{}', value: true }))).toBeUndefined()
})

test('addActionListener registers native once and clears after the last removal', () => {
  const calls: unknown[] = g.__onActionCalls
  const start = calls.length
  const seenA: unknown[] = []
  const seenB: unknown[] = []
  const removeA = Widgets.addActionListener((e) => seenA.push(e))
  const removeB = Widgets.addActionListener((e) => seenB.push(e))
  expect(calls.length - start).toBe(1)
  const native = calls[start] as (json: string) => void
  expect(typeof native).toBe('function')
  native(JSON.stringify({ kind: 'agenda', action: encodeAction('nextFocus', null), value: null }))
  expect(seenA).toEqual([{ kind: 'agenda', name: 'nextFocus', payload: undefined, value: undefined }])
  expect(seenB.length).toBe(1)
  native('garbage')
  expect(seenA.length).toBe(1)
  removeA()
  expect(calls.length - start).toBe(1)
  removeB()
  expect(calls.length - start).toBe(2)
  expect(calls[start + 1]).toBeUndefined()
  const removeC = Widgets.addActionListener(() => {})
  expect(calls.length - start).toBe(3)
  expect(typeof calls[start + 2]).toBe('function')
  removeC()
})
