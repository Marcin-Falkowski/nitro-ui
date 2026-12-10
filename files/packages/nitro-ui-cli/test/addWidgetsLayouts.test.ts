import { afterAll, describe, expect, test } from 'bun:test'
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { addWidgetExtension, nativeTargetNames } from '../src/iosWidgetsProject'

const repo = resolve(import.meta.dir, '../../..')
const examplePbx = join(repo, 'apps/widgets-example/ios/NitroUI.xcodeproj/project.pbxproj')
const templateIos = join(repo, 'packages/nitro-ui-cli/ios')
const evidence = process.env.EVIDENCE_DIR ?? tmpdir()
const cleanup: string[] = []
afterAll(async () => { for (const p of cleanup) await rm(p, { recursive: true, force: true }) })

function bundleId(project: string): string {
  for (const m of project.matchAll(/PRODUCT_BUNDLE_IDENTIFIER = ("?)([^";\n]+)\1;/g)) {
    if (m[2] !== undefined && !m[2].endsWith('.widgets')) return m[2]
  }
  throw new Error('no bundle id in example')
}

function git(cwd: string, ...args: string[]) {
  const r = Bun.spawnSync(['git', ...args], { cwd, stdout: 'pipe', stderr: 'pipe' })
  if (r.exitCode !== 0) throw new Error(`git ${args.join(' ')} failed: ${r.stderr.toString()}`)
}

async function makeApp(root: string): Promise<string> {
  await mkdir(root, { recursive: true })
  await cp(templateIos, join(root, 'ios'), { recursive: true })
  const pbx = join(root, 'ios/NitroUI.xcodeproj/project.pbxproj')
  const id = bundleId(await readFile(examplePbx, 'utf8'))
  const raw = await readFile(pbx, 'utf8')
  console.log(`template has __BUNDLE_IDENTIFIER__: ${raw.includes('__BUNDLE_IDENTIFIER__')}`)
  await writeFile(pbx, raw.replaceAll('__BUNDLE_IDENTIFIER__', id))
  await writeFile(join(root, 'app.json'), JSON.stringify({ name: 'WidgetsExample' }))
  return pbx
}

async function compare(label: string, pbx: string) {
  const got = await readFile(pbx, 'utf8')
  const want = await readFile(examplePbx, 'utf8')
  const same = got === want
  console.log(`[${label}] targets=${JSON.stringify(nativeTargetNames(got))} equalsExample=${same}`)
  if (!same) {
    const d = Bun.spawnSync(['diff', '-u', examplePbx, pbx], { stdout: 'pipe' }).stdout.toString()
    await writeFile(join(evidence, `${label}.diff`), d)
    console.log(d.split('\n').slice(0, 30).join('\n'))
  }
  return { got, same }
}

describe('add-widgets layouts', () => {
  test('no git repo', async () => {
    const parent = await mkdtemp(join(tmpdir(), 'aw-nogit-')); cleanup.push(parent)
    const root = join(parent, 'app')
    const pbx = await makeApp(root)
    await addWidgetExtension(root)
    const { got, same } = await compare('nogit', pbx)
    await addWidgetExtension(root)
    expect(await readFile(pbx, 'utf8')).toBe(got)
    expect(same).toBe(true)
  })

  test('app root is git repo (cwd ios/ is a subdirectory)', async () => {
    const parent = await mkdtemp(join(tmpdir(), 'aw-gitroot-')); cleanup.push(parent)
    const root = join(parent, 'app')
    const pbx = await makeApp(root)
    git(root, 'init', '-q')
    git(root, 'add', '-A')
    let error: unknown
    try { await addWidgetExtension(root) } catch (e) { error = e }
    console.log(`[gitroot] error: ${error instanceof Error ? error.message.split('\n')[0] : 'none'}`)
    expect(error).toBeUndefined()
    const { same } = await compare('gitroot', pbx)
    expect(same).toBe(true)
  })

  test('app nested inside a git repo (monorepo)', async () => {
    const parent = await mkdtemp(join(tmpdir(), 'aw-mono-')); cleanup.push(parent)
    const root = join(parent, 'apps/myapp')
    const pbx = await makeApp(root)
    git(parent, 'init', '-q')
    let error: unknown
    try { await addWidgetExtension(root) } catch (e) { error = e }
    console.log(`[mono] error: ${error instanceof Error ? error.message.split('\n')[0] : 'none'}`)
    expect(error).toBeUndefined()
    const { same } = await compare('mono', pbx)
    expect(same).toBe(true)
  })

  test('drifted project fails with guidance and is unchanged', async () => {
    const parent = await mkdtemp(join(tmpdir(), 'aw-drift-')); cleanup.push(parent)
    const root = join(parent, 'app')
    const pbx = await makeApp(root)
    const drifted = (await readFile(pbx, 'utf8')).replace('/* Begin PBXGroup section */', '/* Begin PBXGroup section */\n\t\tDEADBEEF /* x */ = {isa = PBXGroup; children = (); sourceTree = "<group>"; };').replace(/\t\t\tproductName = NitroUIApp;/, '\t\t\tproductName = Renamed;')
    await writeFile(pbx, drifted)
    let error: unknown
    try { await addWidgetExtension(root) } catch (e) { error = e }
    const msg = error instanceof Error ? error.message : String(error)
    console.log(`[drift] error first line: ${msg.split('\n')[0]}`)
    expect(msg).toContain('differs from the starter template')
    expect(await readFile(pbx, 'utf8')).toBe(drifted)
    expect(await Bun.file(join(root, 'ios/NitroUIWidgets/Widgets.swift')).exists()).toBe(false)
  })
})
