import { describe, expect, test, beforeAll } from 'bun:test'
import { mkdtemp, mkdir, writeFile, readFile, cp } from 'node:fs/promises'
import { existsSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { prepareAndroidWidgets } from '../packages/nitro-ui-cli/src/androidWidgets'

const evidence = process.env.EVIDENCE_DIR ?? join(tmpdir(), 'evidence')
let root = ''
let res = ''

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'nitro-preview-'))
  await mkdir(join(root, 'android/app/src/main'), { recursive: true })
  await writeFile(join(root, 'android/app/src/main/AndroidManifest.xml'), `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="com.example.previewtest">
  <application android:label="Test">
  </application>
</manifest>
`)
  const config = { widgets: 'widgets', scheme: 'previewtest', android: { project: 'android' } } as any
  const declarations = [
    { kind: 'weather', displayName: { en: 'Weather', de: 'Wetter' }, description: 'Shows "the" weather & more', families: ['small', 'medium'], background: '#11223380' },
    { kind: 'my.timer-widget', displayName: 'Timer', description: 'Counts down', families: ['large'], backgroundGradient: { colors: ['#FF0000', 'blue'] } },
    { kind: 'named', displayName: 'Named', description: 'Named bg', families: ['small'], background: 'blue' },
    { kind: 'lockscreen', displayName: 'Lock', description: 'Lock', families: ['accessoryCircular'] },
  ] as any
  await prepareAndroidWidgets(root, config, declarations)
  res = join(root, '.nitro/android/widgets-res')
  await mkdir(evidence, { recursive: true })
  if (existsSync(res)) await cp(res, join(evidence, 'widgets-res'), { recursive: true })
  await cp(join(root, 'android/app/src/main/AndroidManifest.xml'), join(evidence, 'AndroidManifest.generated.xml'))
})

function bg(xml: string): string | undefined {
  return /<LinearLayout[\s\S]*?android:background="([^"]+)"/.exec(xml)?.[1]
}

describe('android widget preview layouts', () => {
  test('preview files generated only for Android families', () => {
    expect(existsSync(join(res, 'layout/nitro_widget_weather_preview.xml'))).toBe(true)
    expect(existsSync(join(res, 'layout/nitro_widget_my_timer_widget_preview.xml'))).toBe(true)
    expect(existsSync(join(res, 'layout/nitro_widget_named_preview.xml'))).toBe(true)
    expect(existsSync(join(res, 'layout/nitro_widget_lockscreen_preview.xml'))).toBe(false)
  })

  test('preview background colors', async () => {
    expect(bg(await readFile(join(res, 'layout/nitro_widget_weather_preview.xml'), 'utf8'))).toBe('#80112233')
    expect(bg(await readFile(join(res, 'layout/nitro_widget_my_timer_widget_preview.xml'), 'utf8'))).toBe('#FF0000')
    expect(bg(await readFile(join(res, 'layout/nitro_widget_named_preview.xml'), 'utf8'))).toBe('#1C2434')
  })

  test('provider xml references preview layout', async () => {
    for (const name of ['weather', 'my_timer_widget', 'named']) {
      const xml = await readFile(join(res, `xml/nitro_widget_${name}.xml`), 'utf8')
      expect(xml).toContain(`android:previewLayout="@layout/nitro_widget_${name}_preview"`)
    }
  })

  test('aapt2 compiles and links generated resources', async () => {
    const sdk = process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT
    expect(sdk).toBeTruthy()
    const bts = readdirSync(join(sdk!, 'build-tools')).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    const aapt2 = join(sdk!, 'build-tools', bts.at(-1)!, 'aapt2')
    const plats = readdirSync(join(sdk!, 'platforms')).filter((n) => /^android-\d+$/.test(n)).sort((a, b) => Number(a.slice(8)) - Number(b.slice(8)))
    const jar = join(sdk!, 'platforms', plats.at(-1)!, 'android.jar')
    const stub = join(root, 'stub-res/layout')
    await mkdir(stub, { recursive: true })
    // Stand-in for the glance-appwidget library resource referenced by initialLayout.
    await writeFile(join(stub, 'glance_default_loading_layout.xml'), '<?xml version="1.0" encoding="utf-8"?>\n<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="match_parent" android:layout_height="match_parent" />\n')
    const run = (args: string[]) => {
      const r = Bun.spawnSync([aapt2, ...args], { stdout: 'pipe', stderr: 'pipe' })
      const out = `$ aapt2 ${args.join(' ')}\nexit=${r.exitCode}\n${r.stdout.toString()}${r.stderr.toString()}`
      return { code: r.exitCode, out }
    }
    const log: string[] = [`build-tools=${bts.at(-1)} platform=${plats.at(-1)}`]
    const c1 = run(['compile', '--dir', res, '-o', join(root, 'widgets.zip')]); log.push(c1.out)
    const c2 = run(['compile', '--dir', join(root, 'stub-res'), '-o', join(root, 'stub.zip')]); log.push(c2.out)
    const l = run(['link', '-o', join(root, 'out.apk'), '-I', jar, '--manifest', join(root, 'android/app/src/main/AndroidManifest.xml'), join(root, 'widgets.zip'), join(root, 'stub.zip')]); log.push(l.out)
    const d = run(['dump', 'xmltree', join(root, 'out.apk'), '--file', 'res/xml/nitro_widget_weather.xml']); log.push(d.out)
    await writeFile(join(evidence, 'aapt2.log'), log.join('\n'))
    console.log(`aapt2 compile=${c1.code},${c2.code} link=${l.code} dump=${d.code}`)
    if (l.code !== 0) console.log(l.out.slice(0, 2000))
    expect(c1.code).toBe(0)
    expect(c2.code).toBe(0)
    expect(l.code).toBe(0)
    expect(d.out).toContain('previewLayout')
  }, 120000)
})
