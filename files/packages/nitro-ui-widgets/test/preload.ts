import { mock } from 'bun:test'

Object.defineProperty(globalThis, '__DEV__', { value: true, configurable: true })
const g = globalThis as any
g.__onActionCalls = [] as unknown[]
g.__data = new Map<string, string>()
const widgets = {
  setOnAction(listener: unknown) { g.__onActionCalls.push(listener) },
  setData(kind: string, json: string) { g.__data.set(kind, json) },
  getData(kind: string) { return g.__data.get(kind) },
  removeData(kind: string) { g.__data.delete(kind) },
  reloadTimelines() {},
  reloadAllTimelines() {},
  getAppGroup() { return 'group.test' },
  getAppGroupPath() { return '/tmp' },
}
class FakeHybrid { args: unknown[]; constructor(...args: unknown[]) { this.args = args } }
mock.module('nitro-core', () => ({
  NitroModules: { getHybridClass(name: string) { return name === 'widgets.Widgets' ? widgets : FakeHybrid }, createHybridObject() { return {} } },
  iOS: () => () => {},
  android: () => () => {},
}))
mock.module('nitro-ui-core', () => ({ Platform: { OS: 'ios', select: (o: any) => o.ios ?? o.default } }))
