import { describe, expect, test } from 'bun:test'
import { existsSync, mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { readAppConfig } from '../../nitro-ui-cli/src/appConfig'

const cli = resolve(import.meta.dir, '../src/cli.ts')

function create(parent: string, name: string) {
  const result = Bun.spawnSync([process.execPath, cli, join(parent, name), '--no-install'], { cwd: parent, stdout: 'pipe', stderr: 'pipe' })
  return { code: result.exitCode, stdout: result.stdout.toString(), stderr: result.stderr.toString() }
}

function read(root: string, path: string) {
  return readFileSync(join(root, path), 'utf8')
}

async function checkProject(name: string, id: string) {
  const parent = mkdtempSync(join(tmpdir(), 'cnu-'))
  const result = create(parent, name)
  console.log(`[${name}] exit=${result.code} stderr=${result.stderr.trim().split('\n').slice(-3).join(' | ')}`)
  expect(result.code).toBe(0)
  const root = join(parent, name)
  const pkg = JSON.parse(read(root, 'package.json'))
  expect(pkg.name).toBe(name.toLowerCase())
  const app = JSON.parse(read(root, 'app.json'))
  expect(app.name).toBe(name)
  const config = await readAppConfig(root)
  expect(config.name).toBe(name)
  const pbx = read(root, 'ios/NitroUI.xcodeproj/project.pbxproj')
  expect(pbx).toContain(`PRODUCT_BUNDLE_IDENTIFIER = ${id};`)
  expect(pbx).not.toContain('__BUNDLE_IDENTIFIER__')
  const plist = read(root, 'ios/NitroUI/Info.plist')
  expect(plist).toContain(`<string>${name}</string>`)
  expect(plist).not.toContain('__DISPLAY_NAME__')
  const gradle = read(root, 'android/app/build.gradle.kts')
  expect(gradle).toContain(`"${id}"`)
  expect(gradle).not.toContain('__APPLICATION_ID__')
  const settings = read(root, 'android/settings.gradle.kts')
  expect(settings).not.toContain('__APP_NAME__')
  const strings = read(root, 'android/app/src/main/res/values/strings.xml')
  expect(strings).toContain(name)
  expect(strings).not.toContain('__APP_NAME__')
  const activityPath = join('android/app/src/main/java', ...id.split('.'), 'MainActivity.kt')
  const activity = read(root, activityPath)
  expect(activity).toContain(`package ${id}`)
  expect(existsSync(join(root, 'android/app/src/main/java/__PACKAGE_PATH__'))).toBe(false)
  expect(existsSync(join(root, '.gitignore'))).toBe(true)
  const gradleIdLine = gradle.split('\n').filter((l) => l.includes(id)).map((l) => l.trim()).join(' ; ')
  const settingsLine = settings.split('\n').filter((l) => l.includes(name)).map((l) => l.trim()).join(' ; ')
  console.log(`[${name}] ok id=${id} pkg=${pkg.name} gradle=${gradleIdLine} settings=${settingsLine}`)
}

describe('create-nitro-ui names', () => {
  test('hyphenated my-nitro-ui-app', async () => {
    await checkProject('my-nitro-ui-app', 'com.example.mynitrouiapp')
  }, 60000)
  test('mixed case with digits My-App2-x9', async () => {
    await checkProject('My-App2-x9', 'com.example.myapp2x9')
  }, 60000)
  test('digit segment a-1', async () => {
    await checkProject('a-1', 'com.example.a1')
  }, 60000)
  test('unchanged StarterApp', async () => {
    await checkProject('StarterApp', 'com.example.starterapp')
  }, 60000)
  for (const bad of ['app-', 'my--app', '2app', 'my_app', '-app', 'a--', 'my.app']) {
    test(`rejects ${bad}`, () => {
      const parent = mkdtempSync(join(tmpdir(), 'cnu-bad-'))
      const result = create(parent, bad)
      console.log(`[${bad}] exit=${result.code} created=${existsSync(join(parent, bad))}`)
      expect(result.code).toBe(1)
      expect(existsSync(join(parent, bad))).toBe(false)
    }, 60000)
  }
})
