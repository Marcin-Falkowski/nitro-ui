import { afterAll, beforeAll, expect, test } from 'bun:test'
import { mkdir, rm, writeFile, stat } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { readAppConfig } from '../src/appConfig'
import { discoverModules, type NativeModule } from '../src/nativeModules'
import { bundleWidgets, findWidgetFiles, findWidgetNativeDependencies, linkedModuleNames, writeLinkedWidgetModules } from '../src/widgets'

const root = resolve(import.meta.dir, '../../../apps/widgets-example')
const frameworkDirectory = resolve(import.meta.dir, '..')
const probeDir = join(root, 'widgets-probe')
const evidence = process.env.EVIDENCE_DIR ?? '/tmp/evidence'
let modules: NativeModule[] = []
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

async function probe(name: string, imports: string, body: string): Promise<string> {
  const path = join(probeDir, `${name}.widget.tsx`)
  await writeFile(path, widget(name.toLowerCase(), imports, body))
  return path
}

async function deps(files: string[]) {
  return await findWidgetNativeDependencies({ root, frameworkDirectory, files, modules })
}

beforeAll(async () => {
  await mkdir(probeDir, { recursive: true })
  await mkdir(evidence, { recursive: true })
  const config = await readAppConfig(root)
  for (const module of await discoverModules(root, config.modules)) {
    const header = join(module.directory, 'nitrogen/generated/apple/c++/include', module.name, `${module.name}Autolinking.hpp`)
    const has = await Bun.file(header).exists()
    console.log(`[probe] app module ${module.wrapper} header=${has}`)
    if (has) modules.push(module)
  }
  baseFiles = await findWidgetFiles(root, config.widgets)
  console.log(`[probe] widget files: ${baseFiles.length}`)
})

afterAll(async () => {
  await rm(probeDir, { recursive: true, force: true })
  await rm(join(root, 'widgets/ZProbeFetch.widget.tsx'), { force: true })
})

test('baseline example links swiftui and not networking', async () => {
  const names = linkedModuleNames(await deps(baseFiles))
  console.log(`[probe] baseline linked: ${JSON.stringify(names)}`)
  expect(names).toContain('nitro-ui-swiftui')
  expect(names).not.toContain('nitro-networking')
}, 180_000)

test('importing nitro-ui-widgets/fetch adds nitro-networking', async () => {
  const file = await probe('ProbeFetch', "import 'nitro-ui-widgets/fetch'", "void fetch")
  const names = linkedModuleNames(await deps([...baseFiles, file]))
  console.log(`[probe] fetch linked: ${JSON.stringify(names)}`)
  expect(names).toContain('nitro-networking')
}, 180_000)

for (const pkg of ['nitro-ui-renderer', 'nitro-links', 'nitro-ui-glass']) {
  test(`widget importing ${pkg} (nitroUIAppExtension:false) fails with its name`, async () => {
    let resolvable = 'no'
    try {
      resolvable = createRequire(join(probeDir, 'x.ts')).resolve(`${pkg}/package.json`)
    } catch {}
    console.log(`[probe] ${pkg} resolvable from widget dir: ${resolvable}`)
    const file = await probe(`Probe${pkg.replace(/[^A-Za-z]/g, '')}`, `import * as ns from '${pkg}'`, 'console.log(ns)')
    let outcome: string
    try {
      const names = linkedModuleNames(await deps([...baseFiles, file]))
      outcome = `NO ERROR, linked=${JSON.stringify(names)}`
    } catch (error) {
      outcome = `ERROR: ${(error as Error).message.split('\n')[0]}`
    }
    console.log(`[probe] ${pkg} outcome: ${outcome}`)
    expect(outcome).toContain(`ERROR: Widgets import`)
    expect(outcome).toContain(pkg)
  }, 180_000)
}

test('bundle --widgets fails on stale links and passes after relinking', async () => {
  const baseline = await deps(baseFiles)
  await writeLinkedWidgetModules(root, baseline)
  const added = join(root, 'widgets/ZProbeFetch.widget.tsx')
  await writeFile(added, widget('zprobefetch', "import 'nitro-ui-widgets/fetch'", 'void fetch'))
  const output = join(evidence, 'widgets.js')
  let stale = 'NO ERROR'
  try {
    await bundleWidgets({ root, xcode: false, release: false, output })
  } catch (error) {
    stale = `ERROR: ${(error as Error).message}`
  }
  console.log(`[probe] stale bundle: ${stale}`)
  expect(stale).toContain('nitro-networking')
  expect(stale).toContain('Run nitro-ui prepare')
  const all = await findWidgetFiles(root, 'widgets')
  await writeLinkedWidgetModules(root, await deps(all))
  await bundleWidgets({ root, xcode: false, release: false, output })
  const size = (await stat(output)).size
  console.log(`[probe] relinked bundle size: ${size}`)
  expect(size).toBeGreaterThan(0)
  const text = await Bun.file(output).text()
  console.log(`[probe] bundle has fallback message: ${text.includes("Widgets don't get fetch by default")}`)
}, 300_000)
