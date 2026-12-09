import { afterAll, describe, expect, test } from 'bun:test'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { discoverModules } from './nativeModules'
import { bundleWidgets, findWidgetNativeDependencies, linkedModuleNames, writeLinkedWidgetModules } from './widgets'

const frameworkDirectory = resolve(import.meta.dir, '..')
const example = resolve(import.meta.dir, '../../../apps/widgets-example')
const fixtures = join(example, 'probe-fixtures')
const T = 120_000

function widgetSource(prelude: string): string {
  return `${prelude}
import { defineWidget, Text } from 'nitro-ui-widgets'

export default defineWidget<{ n: number }>({
  kind: 'probe',
  displayName: 'Probe',
  description: 'Probe',
  families: ['small'],
  placeholder: { n: 0 },
  timeline() {
    return { entries: [{ date: new Date(), data: { n: 1 } }], refresh: 'atEnd' }
  },
  render(data) {
    return <Text>{String(data.n)}</Text>
  },
})
`
}

async function makeApp(name: string, prelude: string) {
  const root = join(fixtures, name)
  await rm(root, { recursive: true, force: true })
  await mkdir(join(root, 'widgets'), { recursive: true })
  await writeFile(join(root, 'package.json'), JSON.stringify({ name: `probe-${name}`, private: true, type: 'module', dependencies: { 'nitro-ui-widgets': 'workspace:*', 'nitro-links': 'workspace:*', 'nitro-ui-renderer': 'workspace:*', react: '^19.3.0' } }, undefined, 2))
  await writeFile(join(root, 'app.json'), JSON.stringify({ name: 'Probe' }))
  const file = join(root, 'widgets/Probe.widget.tsx')
  await writeFile(file, widgetSource(prelude))
  return { root, file }
}

async function deps(root: string, files: string[]) {
  const modules = await discoverModules(root, [])
  return await findWidgetNativeDependencies({ root, frameworkDirectory, files, modules })
}

afterAll(async () => {
  await rm(fixtures, { recursive: true, force: true })
})

describe('widget native dependencies', () => {
  test('widgets-example Agenda reaches widgets + swiftui only', async () => {
    const d = await deps(example, [join(example, 'widgets/Agenda.widget.tsx')])
    console.log('agenda:', JSON.stringify(linkedModuleNames(d)))
    expect(linkedModuleNames(d)).toEqual(['app-nitrowidgets', 'nitro-ui-swiftui'])
  }, T)

  test('minimal widget baseline', async () => {
    const app = await makeApp('baseline', '')
    const d = await deps(app.root, [app.file])
    console.log('baseline:', JSON.stringify(linkedModuleNames(d)))
    expect(linkedModuleNames(d)).toEqual(['app-nitrowidgets', 'nitro-ui-swiftui'])
  }, T)

  test('fetch import adds nitro-networking', async () => {
    const app = await makeApp('fetch', "import 'nitro-ui-widgets/fetch'")
    const d = await deps(app.root, [app.file])
    console.log('fetch:', JSON.stringify(linkedModuleNames(d)), JSON.stringify(d.frameworkModules))
    expect(linkedModuleNames(d)).toEqual(['app-nitrowidgets', 'nitro-networking', 'nitro-ui-swiftui'])
    expect(d.frameworkModules.find((m) => m.packageName === 'nitro-networking')).toEqual({ packageName: 'nitro-networking', name: 'NitroUINetworking', namespace: 'networking' })
  }, T)

  test('renderer import fails naming nitro-ui-renderer', async () => {
    const app = await makeApp('renderer', "import * as Renderer from 'nitro-ui-renderer'\nconsole.log(Object.keys(Renderer).length)")
    let message = '<no error>'
    try { await deps(app.root, [app.file]) } catch (error) { message = String(error) }
    console.log('renderer:', message)
    expect(message).toMatch(/nitro-ui-renderer.*can't run in an app extension/)
  }, T)

  test('nitro-links app module fails naming nitro-links', async () => {
    const app = await makeApp('links', "import * as Links from 'nitro-links'\nconsole.log(Object.keys(Links).length)")
    let message = '<no error>'
    try { await deps(app.root, [app.file]) } catch (error) { message = String(error) }
    console.log('links:', message)
    expect(message).toMatch(/nitro-links.*can't run in an app extension/)
  }, T)
})

describe('bundleWidgets linked-module check', () => {
  test('missing linked-modules.json asks for prepare', async () => {
    const app = await makeApp('missing', '')
    let message = '<no error>'
    try { await bundleWidgets({ root: app.root, xcode: false, release: false, output: 'out.js' }) } catch (error) { message = String(error) }
    console.log('missing:', message)
    expect(message).toContain('Run nitro-ui prepare before bundling widgets.')
  }, T)

  test('stale link set (fetch added after prepare) fails', async () => {
    const app = await makeApp('stale', '')
    await writeLinkedWidgetModules(app.root, await deps(app.root, [app.file]))
    console.log('stale linked:', (await Bun.file(join(app.root, '.nitro/widgets/linked-modules.json')).text()).trim())
    await writeFile(app.file, widgetSource("import 'nitro-ui-widgets/fetch'"))
    let message = '<no error>'
    try { await bundleWidgets({ root: app.root, xcode: false, release: false, output: 'out.js' }) } catch (error) { message = String(error) }
    console.log('stale:', message)
    expect(message).toMatch(/nitro-networking.*Run nitro-ui prepare/)
    expect(await Bun.file(join(app.root, 'out.js')).exists()).toBe(false)
  }, T)

  test('fresh link set bundles; fetch fallback precedes networking install', async () => {
    const app = await makeApp('fresh', "import 'nitro-ui-widgets/fetch'")
    await writeLinkedWidgetModules(app.root, await deps(app.root, [app.file]))
    await bundleWidgets({ root: app.root, xcode: false, release: false, output: 'out.js' })
    const out = await Bun.file(join(app.root, 'out.js')).text()
    await Bun.write(join(process.env.EVIDENCE_DIR ?? '/tmp', 'fresh-widgets.js'), out)
    const stub = out.indexOf("Widgets don't get fetch by default")
    const install = out.search(/globalThis\.fetch\s*=/)
    console.log('fresh: bytes', out.length, 'stubIndex', stub, 'installIndex', install)
    expect(stub).toBeGreaterThan(-1)
    expect(install).toBeGreaterThan(stub)
  }, T)
})
