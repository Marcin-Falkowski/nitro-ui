import { expect, mock, test } from 'bun:test'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

Object.defineProperty(globalThis, '__DEV__', { value: true, configurable: true })

const setTimelinesCalls: Array<[string, string]> = []
const setWidgetTimelinesCalls: Array<[string, number, string]> = []
// Exactly the string-valued JSON NitroWidgetConfigActivity writes with result.put(name, read()).
const saved: Record<number, string> = {
  7: JSON.stringify({ goal: '40.0', theme: 'forest', tags: JSON.stringify(['a', 'c']), enabled: 'true', project: JSON.stringify({ value: 'p1', id: 'p1', title: 'Project One' }) }),
  9: JSON.stringify({ goal: '', theme: 'bogus', tags: '[]', enabled: 'false', project: '' }),
  11: JSON.stringify({ anything: 'x' }),
}
let updateListener: ((kind: string) => void) | undefined
const fake = {
  setTimelines(kind: string, json: string) { setTimelinesCalls.push([kind, json]) },
  setWidgetTimelines(kind: string, id: number, json: string) { setWidgetTimelinesCalls.push([kind, id, json]) },
  getWidgetConfiguration(_kind: string, id: number) { return saved[id] },
  getPlacedWidgets() {
    return [
      { id: 7, kind: 'week', width: 320, height: 150 },
      { id: 8, kind: 'week', width: 320, height: 150 },
      { id: 9, kind: 'week', width: 320, height: 150 },
      { id: 11, kind: 'agenda', width: 320, height: 150 },
    ]
  },
  setOnUpdateRequest(listener: (kind: string) => void) { updateListener = listener },
  setOnAction(_listener: unknown) {},
  getURLScheme() { return undefined },
}

mock.module('nitro-core', () => ({
  NitroModules: { getHybridClass: (name: string) => (name === 'widgets.AndroidWidgets' ? fake : {}) },
  Android: () => () => undefined,
  iOS: () => () => undefined,
}))
mock.module(join(import.meta.dir, '../src/specs/AndroidWidgets.nitro.ts'), () => ({ AndroidWidgets: fake }))
try {
  const swiftuiIndex = Bun.resolveSync('nitro-ui-swiftui', join(import.meta.dir, '..'))
  mock.module(join(dirname(swiftuiIndex), 'specs/SwiftUITree.nitro.ts'), () => ({ SwiftUITree: class { constructor(public nodes: unknown, public root: unknown) {} } }))
} catch (error) {
  console.log('could not pre-mock SwiftUITree spec:', String(error))
}

const { registerAndroidWidgets, renderAndroidWidget } = await import('../src/android')
const { defineWidget } = await import('../src/defineWidget')

const text = (value: string): any => ({ node: { text: value, font: {}, strikethrough: false, modifiers: {} }, children: [] })

const week = defineWidget({
  kind: 'week',
  displayName: 'Week',
  description: 'Week',
  families: ['medium'],
  parameters: [
    { name: 'goal', title: 'Goal', type: 'number', default: 25 },
    { name: 'theme', title: 'Theme', type: 'enum', default: 'indigo', options: [{ value: 'indigo', title: 'Indigo' }, { value: 'forest', title: 'Forest' }] },
    { name: 'tags', title: 'Tags', type: 'enumArray', options: [{ value: 'a', title: 'A' }, { value: 'b', title: 'B' }, { value: 'c', title: 'C' }] },
    { name: 'enabled', title: 'Enabled', type: 'boolean', default: false },
    { name: 'project', title: 'Project', type: 'entity' },
  ],
  placeholder: {},
  timeline(context: any) {
    return { entries: [{ date: new Date(0), data: context.configuration }], refresh: 'never' as const }
  },
  render(data: any) {
    return text(JSON.stringify(data))
  },
} as any)

const agenda = defineWidget({
  kind: 'agenda',
  displayName: 'Agenda',
  description: 'Agenda',
  families: ['medium'],
  placeholder: {},
  timeline() { return { entries: [{ date: new Date(0), data: {} }], refresh: 'never' as const } },
  render() { return text('{}') },
} as any)

function rendered(json: string): any {
  const payload = JSON.parse(json)
  const entry = payload.families[0].entries[0]
  return JSON.parse(entry.nodes[entry.root].text)
}

const evidence = process.env.EVIDENCE_DIR ?? '/tmp/evidence'

test('per-instance configuration saved by the Android config activity reaches that instance timeline', async () => {
  registerAndroidWidgets([week, agenda])
  await renderAndroidWidget('week')
  await renderAndroidWidget('agenda')
  await mkdir(evidence, { recursive: true })
  await writeFile(join(evidence, 'calls.json'), JSON.stringify({ setTimelinesCalls, setWidgetTimelinesCalls }, null, 2))

  const weekDefault = setTimelinesCalls.find(([kind]) => kind === 'week')
  expect(weekDefault).toBeDefined()
  console.log('default week config:', JSON.stringify(rendered(weekDefault![1])))
  expect(rendered(weekDefault![1])).toMatchObject({ goal: 25, theme: 'indigo', enabled: false })

  console.log('setWidgetTimelines calls:', setWidgetTimelinesCalls.map(([kind, id, json]) => `${kind}#${id} ${JSON.stringify(rendered(json))}`))
  const ids = setWidgetTimelinesCalls.map(([kind, id]) => `${kind}#${id}`).sort()
  expect(ids).toEqual(['week#7', 'week#9'])

  const seven = rendered(setWidgetTimelinesCalls.find(([, id]) => id === 7)![2])
  expect(seven).toEqual({ goal: 40, theme: 'forest', tags: ['a', 'c'], enabled: true, project: { id: 'p1', title: 'Project One' } })

  const nine = rendered(setWidgetTimelinesCalls.find(([, id]) => id === 9)![2])
  expect(nine.goal).toBe(25)
  expect(nine.theme).toBe('indigo')
  expect(nine.tags).toEqual([])
  expect(nine.enabled).toBe(false)
  expect(nine.project).toBeUndefined()
})

test('a native update request re-renders configured instances', async () => {
  expect(updateListener).toBeDefined()
  const before = setWidgetTimelinesCalls.length
  updateListener!('week')
  const deadline = Date.now() + 3000
  while (setWidgetTimelinesCalls.length < before + 2 && Date.now() < deadline) await Bun.sleep(20)
  const added = setWidgetTimelinesCalls.slice(before).map(([kind, id]) => `${kind}#${id}`).sort()
  console.log('after update request:', added)
  expect(added).toEqual(['week#7', 'week#9'])
})
