import { afterAll, beforeAll, expect, test } from 'bun:test'
import { realpath, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { readAppConfig } from '../src/appConfig'
import type { NativeModule } from '../src/nativeModules'
import * as widgets from '../src/widgets'

const root = resolve(import.meta.dir, '../../../apps/widgets-example')
const frameworkDirectory = resolve(import.meta.dir, '..')
const packagesDir = resolve(import.meta.dir, '../..')
let widgetsDir = ''
let baseFiles: string[] = []
const probeFiles: string[] = []
let links: NativeModule
let glass: NativeModule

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

async function outcomeFor(name: string, importLine: string | undefined, use: string, modules: NativeModule[]): Promise<string> {
  const files = [...baseFiles]
  let file: string | undefined
  if (importLine !== undefined) {
    file = join(widgetsDir, `Probe${name}.widget.tsx`)
    probeFiles.push(file)
    await writeFile(file, widgetSource(`probe-${name.toLowerCase()}`, importLine, use))
    files.push(file)
  }
  let outcome: string
  try {
    const deps = await widgets.findWidgetNativeDependencies({ root, frameworkDirectory, files, modules })
    outcome = `OK modules=${JSON.stringify(deps.modules.map((m) => m.wrapper))} framework=${JSON.stringify(deps.frameworkModules.map((m) => m.packageName))}`
  } catch (e) {
    outcome = `ERROR ${String((e as Error).message ?? e).replace(/\s+/g, ' ').slice(0, 400)}`
  } finally {
    if (file !== undefined) await rm(file, { force: true })
  }
  console.log(`[probe] ${name}: ${outcome}`)
  return outcome
}

beforeAll(async () => {
  const config = await readAppConfig(root)
  widgetsDir = join(root, config.widgets)
  baseFiles = await widgets.findWidgetFiles(root, config.widgets)
  links = { directory: await realpath(join(packagesDir, 'nitro-links')), name: 'NitroLinks', wrapper: 'app-nitrolinks', namespace: 'links', androidLibrary: 'NitroLinks' }
  glass = { directory: await realpath(join(packagesDir, 'nitro-ui-glass')), name: 'NitroGlass', wrapper: 'app-nitroglass', namespace: 'glass', androidLibrary: 'NitroGlass' }
  console.log(`[probe] links=${links.directory} glass=${glass.directory}`)
})

afterAll(async () => {
  for (const f of probeFiles) await rm(f, { force: true })
})

test('unsafe app modules present but not reached do not throw', async () => {
  const outcome = await outcomeFor('Unreached', undefined, '', [links, glass])
  expect(outcome).toStartWith('OK')
  expect(outcome).not.toContain('app-nitrolinks')
}, 180_000)

test('widget reaching nitro-links app module is rejected', async () => {
  const outcome = await outcomeFor('Links', "import { Linking } from '../../../packages/nitro-links/src/index.ts'", 'Linking', [links])
  expect(outcome).not.toContain('RESOLVE')
  expect(outcome).toContain("can't run in an app extension")
  expect(outcome).toContain('app-nitrolinks')
}, 180_000)

test('widget reaching nitro-ui-glass app module is rejected', async () => {
  const outcome = await outcomeFor('Glass', "import * as Glass from '../../../packages/nitro-ui-glass/src/index.ts'", 'Glass', [glass])
  expect(outcome).not.toContain('RESOLVE')
  expect(outcome).toContain("can't run in an app extension")
  expect(outcome).toContain('app-nitroglass')
}, 180_000)
