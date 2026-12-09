import { afterAll, beforeAll, expect, test } from 'bun:test'
import { mkdir, rm, writeFile, readFile, copyFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { readAppConfig } from '../src/appConfig'
import { discoverModules, type NativeModule } from '../src/nativeModules'
import * as widgets from '../src/widgets'

const root = resolve(import.meta.dir, '../../../apps/widgets-example')
const frameworkDirectory = resolve(import.meta.dir, '..')
const evidence = resolve(process.env.EVIDENCE_DIR ?? '/tmp/evidence')
const linkedPath = join(root, '.nitro/widgets/linked-modules.json')
const backup = join(evidence, 'linked-modules.backup.json')
let hadLinked = false
const modules: NativeModule[] = []
let widgetsDir = ''
let probeFile = ''
let baseFiles: string[] = []
let baselineNames: string[] = []

const fetchWidget = `import 'nitro-ui-widgets/fetch'
import { defineWidget, Text } from 'nitro-ui-widgets'
export default defineWidget<null>({
  kind: 'probe-fetch',
  displayName: 'Probe',
  description: 'Probe',
  families: ['small'],
  placeholder: null,
  async timeline() {
    const r = await fetch('https://example.com')
    console.log(typeof r)
    return { entries: [{ date: new Date(), data: null }], refresh: 'atEnd' }
  },
  render() {
    return <Text>probe</Text>
  },
})
`

function names(deps: any): { modules: string[]; framework: string[] } {
  return { modules: deps.modules.map((m: any) => m.wrapper), framework: deps.frameworkModules.map((m: any) => m.packageName) }
}

async function setLinked(list: string[] | undefined) {
  if (list === undefined) { await rm(linkedPath, { force: true }); return }
  await mkdir(join(root, '.nitro/widgets'), { recursive: true })
  await writeFile(linkedPath, JSON.stringify(list, undefined, 2) + '\n')
}

async function runBundle(name: string): Promise<{ error?: string; output: string }> {
  const output = join(evidence, `${name}.js`)
  await rm(output, { force: true })
  try {
    await (widgets as any).bundleWidgets({ root, xcode: false, release: false, output })
    return { output }
  } catch (e) {
    const msg = String((e as Error).message ?? e).replace(/\s+/g, ' ').slice(0, 400)
    return { error: msg, output }
  }
}

beforeAll(async () => {
  await mkdir(evidence, { recursive: true })
  hadLinked = existsSync(linkedPath)
  if (hadLinked) await copyFile(linkedPath, backup)
  const config = await readAppConfig(root)
  for (const module of await discoverModules(root, config.modules)) {
    const header = join(module.directory, 'nitrogen/generated/apple/c++/include', module.name, `${module.name}Autolinking.hpp`)
    if (await Bun.file(header).exists()) modules.push(module)
  }
  widgetsDir = join(root, config.widgets)
  baseFiles = await widgets.findWidgetFiles(root, config.widgets)
  probeFile = join(widgetsDir, 'ProbeFetch.widget.tsx')
  console.log(`[probe] widgetsDir=${config.widgets} baseFiles=${baseFiles.length} modules=${JSON.stringify(modules.map((m) => m.wrapper))}`)
})

afterAll(async () => {
  await rm(probeFile, { force: true })
  if (hadLinked) await copyFile(backup, linkedPath)
  else await rm(linkedPath, { force: true })
})

test('baseline widgets do not reach nitro-networking', async () => {
  const deps = await widgets.findWidgetNativeDependencies({ root, frameworkDirectory, files: baseFiles, modules })
  const n = names(deps)
  baselineNames = [...n.framework, ...n.modules].sort()
  console.log(`[probe] baseline ${JSON.stringify(n)}`)
  expect(n.framework).not.toContain('nitro-networking')
}, 180_000)

test('importing nitro-ui-widgets/fetch adds nitro-networking', async () => {
  await writeFile(probeFile, fetchWidget)
  let outcome: string
  try {
    const deps = await widgets.findWidgetNativeDependencies({ root, frameworkDirectory, files: [...baseFiles, probeFile], modules })
    outcome = `OK ${JSON.stringify(names(deps))}`
  } catch (e) {
    outcome = `ERROR ${String((e as Error).message).replace(/\s+/g, ' ').slice(0, 400)}`
  }
  console.log(`[probe] fetch deps: ${outcome}`)
  expect(outcome).toStartWith('OK')
  expect(outcome).toContain('nitro-networking')
}, 180_000)

test('bundleWidgets without linked-modules.json asks for prepare', async () => {
  await setLinked(undefined)
  const r = await runBundle('missing')
  console.log(`[probe] missing linked: ${r.error ?? 'NO ERROR'}`)
  expect(r.error ?? '').toContain('Run nitro-ui prepare before bundling widgets')
}, 180_000)

test('bundleWidgets with stale links names nitro-networking', async () => {
  await writeFile(probeFile, fetchWidget)
  await setLinked(baselineNames)
  const r = await runBundle('stale')
  console.log(`[probe] stale linked=${JSON.stringify(baselineNames)}: ${r.error ?? 'NO ERROR'}`)
  expect(r.error ?? '').toContain('nitro-networking')
  expect(r.error ?? '').toContain('Run nitro-ui prepare')
  expect(existsSync(r.output)).toBe(false)
}, 180_000)

test('bundleWidgets with networking linked succeeds and keeps the fetch stub', async () => {
  await writeFile(probeFile, fetchWidget)
  await setLinked([...baselineNames, 'nitro-networking'].sort())
  const r = await runBundle('fresh')
  console.log(`[probe] fresh: ${r.error ?? 'NO ERROR'}`)
  expect(r.error).toBeUndefined()
  const text = await readFile(r.output, 'utf8')
  console.log(`[probe] fresh bundle bytes=${text.length} stub=${text.includes("Widgets don't get fetch by default")} install=${text.includes('installNetworkingGlobals')}`)
  expect(text).toContain("Widgets don't get fetch by default")
}, 180_000)

test('bundleWidgets with extra linked modules and no fetch widget succeeds', async () => {
  await rm(probeFile, { force: true })
  await setLinked([...baselineNames, 'nitro-networking'].sort())
  const r = await runBundle('superset')
  console.log(`[probe] superset: ${r.error ?? 'NO ERROR'}`)
  expect(r.error).toBeUndefined()
}, 180_000)
