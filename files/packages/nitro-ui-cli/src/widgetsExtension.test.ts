import { afterEach, beforeAll, expect, test } from 'bun:test'
import { lstat, mkdir, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { readAppConfig } from './appConfig'
import { discoverModules } from './nativeModules'
import { bundleWidgets, findWidgetFiles, findWidgetNativeDependencies, linkedModuleNames, writeLinkedWidgetModules } from './widgets'

const framework = resolve(import.meta.dir, '..')
const root = resolve(framework, '../../apps/widgets-example')
const extra = join(root, 'widgets/Extra.widget.tsx')
const pkgPath = join(root, 'package.json')
let originalPkg = ''
const createdLinks: string[] = []

beforeAll(async () => {
  originalPkg = await readFile(pkgPath, 'utf8')
})

afterEach(async () => {
  await rm(extra, { force: true })
  await writeFile(pkgPath, originalPkg)
  for (const link of createdLinks.splice(0)) await rm(link, { force: true })
})

async function exists(path: string) {
  try { await lstat(path); return true } catch { return false }
}

async function linkPackage(name: string) {
  const dir = join(root, 'node_modules')
  await mkdir(dir, { recursive: true })
  const target = join(dir, name)
  if (await exists(target)) return
  await symlink(resolve(framework, '..', name), target)
  createdLinks.push(target)
}

async function writeExtra(imports: string, body: string) {
  await writeFile(extra, `${imports}
import { defineWidget, Text } from 'nitro-ui-widgets'

export default defineWidget<null>({
  kind: 'extra',
  displayName: 'Extra',
  description: 'Extra',
  families: ['small'],
  placeholder: null,
  timeline() {
    ${body}
    return { entries: [{ date: new Date(), data: null }], refresh: 'atEnd' }
  },
  render() {
    return <Text>x</Text>
  },
})
`)
}

async function deps() {
  const config = await readAppConfig(root)
  const modules = await discoverModules(root, config.modules)
  console.log('[modules]', JSON.stringify(modules.map((m) => m.wrapper)))
  const files = await findWidgetFiles(root, config.widgets)
  return findWidgetNativeDependencies({ root, frameworkDirectory: framework, files, modules })
}

async function outcome(label: string): Promise<{ names?: string[]; error?: string }> {
  try {
    const names = linkedModuleNames(await deps())
    console.log(`[${label}] linked=${JSON.stringify(names)}`)
    return { names }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.log(`[${label}] threw: ${message.slice(0, 400)}`)
    return { error: message }
  }
}

test('example widgets reach swiftui, not networking', async () => {
  const r = await outcome('base')
  expect(r.error).toBeUndefined()
  expect(r.names).toContain('nitro-ui-swiftui')
  expect(r.names).not.toContain('nitro-networking')
}, 180000)

test('fetch import adds nitro-networking', async () => {
  await writeExtra("import 'nitro-ui-widgets/fetch'", 'void fetch')
  const r = await outcome('fetch')
  expect(r.error).toBeUndefined()
  expect(r.names).toContain('nitro-networking')
}, 180000)

test('runtime import of nitro-ui-renderer fails naming it', async () => {
  await writeExtra("import * as Renderer from 'nitro-ui-renderer'", 'console.log(Renderer)')
  const r = await outcome('renderer')
  expect(r.error ?? '').toMatch(/nitro-ui-renderer.*can't run in an app extension/)
}, 180000)

test('nitro-links import (resolvable, not an app dependency) fails naming it', async () => {
  await linkPackage('nitro-links')
  await writeExtra("import * as Links from 'nitro-links'", 'console.log(Links)')
  const r = await outcome('links-nodep')
  expect(r.error ?? '').toMatch(/nitro-links.*can't run in an app extension/)
}, 180000)

test('nitro-links import as an app dependency fails naming it', async () => {
  await linkPackage('nitro-links')
  const pkg = JSON.parse(originalPkg)
  pkg.dependencies['nitro-links'] = 'workspace:*'
  await writeFile(pkgPath, JSON.stringify(pkg, undefined, 2))
  await writeExtra("import * as Links from 'nitro-links'", 'console.log(Links)')
  const r = await outcome('links-dep')
  expect(r.error ?? '').toMatch(/nitro-links.*can't run in an app extension/)
}, 180000)

test('nitro-ui-glass import as an app dependency fails naming it', async () => {
  await linkPackage('nitro-ui-glass')
  const pkg = JSON.parse(originalPkg)
  pkg.dependencies['nitro-ui-glass'] = 'workspace:*'
  await writeFile(pkgPath, JSON.stringify(pkg, undefined, 2))
  await writeExtra("import * as Glass from 'nitro-ui-glass'", 'console.log(Glass)')
  const r = await outcome('glass-dep')
  expect(r.error ?? '').toMatch(/nitro-ui-glass.*can't run in an app extension/)
}, 180000)

test('bundle --widgets fails when fetch is added after prepare', async () => {
  await writeLinkedWidgetModules(root, await deps())
  console.log('[stale] linked-modules.json=', (await readFile(join(root, '.nitro/widgets/linked-modules.json'), 'utf8')).trim().replace(/\s+/g, ''))
  await writeExtra("import 'nitro-ui-widgets/fetch'", 'void fetch')
  let message = ''
  try {
    await bundleWidgets({ root, xcode: false, release: false, output: '/tmp/widgets-out.js' })
  } catch (error) {
    message = error instanceof Error ? error.message : String(error)
  }
  console.log(`[stale] threw: ${message.slice(0, 400)}`)
  expect(message).toMatch(/nitro-networking.*Run nitro-ui prepare/)
}, 180000)
