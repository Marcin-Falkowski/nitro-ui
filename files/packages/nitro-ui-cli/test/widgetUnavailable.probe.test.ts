import { afterAll, beforeAll, expect, test } from 'bun:test'
import { mkdir, rm, writeFile, appendFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { readAppConfig } from '../src/appConfig'
import { discoverModules, type NativeModule } from '../src/nativeModules'
import { findWidgetFiles, findWidgetNativeDependencies } from '../src/widgets'

const root = resolve(import.meta.dir, '../../../apps/widgets-example')
const frameworkDirectory = resolve(import.meta.dir, '..')
const probeDir = join(root, 'widgets-probe')
const evidence = resolve(process.env.EVIDENCE_DIR ?? '/tmp/evidence')
const modules: NativeModule[] = []
let baseFiles: string[] = []

function widget(kind: string, imports: string, body: string): string {
  return `${imports}
import { defineWidget, Text } from 'nitro-ui-widgets'
export default defineWidget<null>({
  kind: '${kind}',
  displayName: 'Probe',
  description: 'Probe',
  families: ['small'],
  placeholder: null,
  timeline() {
    ${body}
    return { entries: [{ date: new Date(), data: null }], refresh: 'atEnd' }
  },
  render() {
    return <Text>probe</Text>
  },
})
`
}

async function attempt(name: string, imports: string, body: string): Promise<string> {
  const path = join(probeDir, `${name}.widget.tsx`)
  await writeFile(path, widget(name.toLowerCase(), imports, body))
  try {
    const deps = await findWidgetNativeDependencies({ root, frameworkDirectory, files: [...baseFiles, path], modules })
    return `NO ERROR modules=${JSON.stringify(deps.modules.map((m) => m.wrapper))} framework=${JSON.stringify(deps.frameworkModules.map((m) => m.packageName))}`
  } catch (error) {
    const message = String((error as Error).message ?? error)
    await appendFile(join(evidence, 'errors.log'), `=== ${name}\n${message}\n`)
    return `ERROR: ${message.replace(/\s+/g, ' ').slice(0, 400)}`
  } finally {
    await rm(path, { force: true })
  }
}

beforeAll(async () => {
  await mkdir(probeDir, { recursive: true })
  await mkdir(evidence, { recursive: true })
  const config = await readAppConfig(root)
  for (const module of await discoverModules(root, config.modules)) {
    const header = join(module.directory, 'nitrogen/generated/apple/c++/include', module.name, `${module.name}Autolinking.hpp`)
    const has = await Bun.file(header).exists()
    console.log(`[probe] app module ${module.wrapper} dir=${module.directory.split('/').slice(-2).join('/')} header=${has}`)
    if (has) modules.push(module)
  }
  baseFiles = await findWidgetFiles(root, config.widgets)
  console.log(`[probe] baseFiles=${baseFiles.length}`)
})

afterAll(async () => {
  await rm(probeDir, { recursive: true, force: true })
})

test('baseline: no extra imports does not throw', async () => {
  const outcome = await attempt('ProbeBaseline', '', '')
  console.log(`[probe] baseline: ${outcome}`)
  expect(outcome).toStartWith('NO ERROR')
}, 180_000)

test('renderer full import: raw outcome (diagnostic)', async () => {
  const outcome = await attempt('ProbeRendererFull', "import * as ns from 'nitro-ui-renderer'", 'console.log(ns)')
  console.log(`[probe] renderer-full: ${outcome}`)
  expect(outcome.length).toBeGreaterThan(0)
}, 180_000)

test('renderer /symbols subpath fails naming nitro-ui-renderer', async () => {
  const outcome = await attempt('ProbeRendererSymbols', "import * as ns from 'nitro-ui-renderer/symbols'", 'console.log(ns)')
  console.log(`[probe] renderer-symbols: ${outcome}`)
  expect(outcome).toContain('Widgets import')
  expect(outcome).toContain('nitro-ui-renderer')
}, 180_000)

for (const pkg of ['nitro-links', 'nitro-ui-glass']) {
  test(`app dependency ${pkg} fails with an extension error`, async () => {
    const outcome = await attempt(`Probe${pkg.replace(/[^A-Za-z]/g, '')}`, `import * as ns from '${pkg}'`, 'console.log(ns)')
    console.log(`[probe] ${pkg}: ${outcome}`)
    expect(outcome).toContain("can't run in an app extension")
  }, 180_000)
}
