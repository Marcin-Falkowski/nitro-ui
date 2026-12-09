import { afterAll, beforeAll, expect, test } from 'bun:test'
import { rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { readAppConfig } from '../src/appConfig'
import { discoverModules, type NativeModule } from '../src/nativeModules'
import * as widgets from '../src/widgets'

const root = resolve(import.meta.dir, '../../../apps/widgets-example')
const frameworkDirectory = resolve(import.meta.dir, '..')
const modules: NativeModule[] = []
let widgetsDir = ''
let baseFiles: string[] = []
const probeFiles: string[] = []

function widgetSource(kind: string, importLine: string, use: string): string {
  return `${importLine}
import { defineWidget, Text } from 'nitro-ui-widgets'
export default defineWidget<null>({
  kind: '${kind}',
  displayName: 'Probe',
  description: 'Probe',
  families: ['small'],
  placeholder: null,
  async timeline() {
    console.log(typeof ${use})
    return { entries: [{ date: new Date(), data: null }], refresh: 'atEnd' }
  },
  render() {
    return <Text>probe</Text>
  },
})
`
}

async function outcomeFor(name: string, importLine: string, use: string): Promise<string> {
  const file = join(widgetsDir, `Probe${name}.widget.tsx`)
  probeFiles.push(file)
  await writeFile(file, widgetSource(`probe-${name.toLowerCase()}`, importLine, use))
  let outcome: string
  try {
    const deps = await widgets.findWidgetNativeDependencies({ root, frameworkDirectory, files: [...baseFiles, file], modules })
    outcome = `OK modules=${JSON.stringify(deps.modules.map((m) => m.wrapper))} framework=${JSON.stringify(deps.frameworkModules.map((m) => m.packageName))}`
  } catch (e) {
    outcome = `ERROR ${String((e as Error).message ?? e).replace(/\s+/g, ' ').slice(0, 300)}`
  } finally {
    await rm(file, { force: true })
  }
  console.log(`[probe] ${name}: ${outcome}`)
  return outcome
}

beforeAll(async () => {
  const config = await readAppConfig(root)
  const discovered = await discoverModules(root, config.modules)
  for (const module of discovered) {
    const header = join(module.directory, 'nitrogen/generated/apple/c++/include', module.name, `${module.name}Autolinking.hpp`)
    if (await Bun.file(header).exists()) modules.push(module)
  }
  widgetsDir = join(root, config.widgets)
  baseFiles = await widgets.findWidgetFiles(root, config.widgets)
  let linksResolves = 'no'
  try { linksResolves = Bun.resolveSync('nitro-links', widgetsDir) } catch {}
  console.log(`[probe] discovered=${JSON.stringify(discovered.map((m) => m.wrapper))} withHeader=${JSON.stringify(modules.map((m) => m.wrapper))} nitroLinksResolvesFromWidgets=${linksResolves}`)
})

afterAll(async () => {
  for (const f of probeFiles) await rm(f, { force: true })
})

test('baseline example widgets pass the extension check', async () => {
  let outcome = 'OK'
  try {
    await widgets.findWidgetNativeDependencies({ root, frameworkDirectory, files: baseFiles, modules })
  } catch (e) {
    outcome = `ERROR ${String((e as Error).message).slice(0, 300)}`
  }
  console.log(`[probe] baseline: ${outcome}`)
  expect(outcome).toBe('OK')
}, 180_000)

test('widget importing nitro-ui-renderer/symbols is rejected naming nitro-ui-renderer', async () => {
  const outcome = await outcomeFor('Renderer', "import { loadSymbolImage } from 'nitro-ui-renderer/symbols'", 'loadSymbolImage')
  expect(outcome).toContain("Widgets import nitro-ui-renderer, which can't run in an app extension")
}, 180_000)

test('widget importing nitro-links is rejected naming nitro-links (README claim)', async () => {
  const outcome = await outcomeFor('Links', "import { Linking } from 'nitro-links'", 'Linking')
  expect(outcome).not.toContain('RESOLVE_ERROR')
  expect(outcome).toContain("can't run in an app extension")
  expect(outcome).toContain('nitro-links')
}, 180_000)
