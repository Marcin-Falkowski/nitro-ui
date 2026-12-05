import { describe, expect, test, mock } from 'bun:test'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

describe('compilation cache plumbing', () => {
  test('compilationCacheSettings defaults on and can be disabled', async () => {
    const { compilationCacheSettings } = await import('./compilationCache')
    const enabled = compilationCacheSettings({ ios: { compilationCache: true } } as any)
    expect(enabled).toContain('COMPILATION_CACHE_ENABLE_CACHING=YES')
    expect(enabled.some((s: string) => s.startsWith('COMPILATION_CACHE_CAS_PATH='))).toBe(true)
    expect(compilationCacheSettings({ ios: { compilationCache: false } } as any)).toEqual([])
  })

  test('prepare writes xcconfig toggle only when enabled', async () => {
    const root = await mkdtemp(join(tmpdir(), 'nitro-cache-prepare-'))
    try {
      await writeFile(join(root, 'app.json'), JSON.stringify({ name: 'TestApp' }))
      await mkdir(join(root, 'ios', 'NitroUI.xcodeproj'), { recursive: true })
      const prep = await import('./prepare')
      await prep.prepare(root, false)
      const enabled = await Bun.file(join(root, '.nitro', 'NitroUI.xcconfig')).text()
      expect(enabled).toContain('COMPILATION_CACHE_ENABLE_CACHING = YES')

      await writeFile(join(root, 'app.json'), JSON.stringify({ name: 'TestApp', ios: { compilationCache: false } }))
      await prep.prepare(root, false)
      const disabled = await Bun.file(join(root, '.nitro', 'NitroUI.xcconfig')).text()
      expect(disabled).not.toContain('COMPILATION_CACHE_ENABLE_CACHING = YES')
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  test('start forwards repeated --ios-build-setting flags only when enabled', async () => {
    const root = await mkdtemp(join(tmpdir(), 'nitro-cache-start-'))
    const calls: string[][] = []
    const originalSpawn = Bun.spawn
    ;(Bun as any).spawn = ((args: string[]) => {
      calls.push(args)
      return { exited: Promise.resolve(0) }
    }) as any
    try {
      await writeFile(join(root, 'app.json'), JSON.stringify({ name: 'TestApp' }))
      const { start } = await import('./start')
      await start(root)
      const enabledArgs = calls.at(-1)!
      const enabledFlags = enabledArgs.filter((arg) => arg === '--ios-build-setting').length
      expect(enabledFlags).toBe(2)
      expect(enabledArgs).toContain('COMPILATION_CACHE_ENABLE_CACHING=YES')
      expect(enabledArgs.some((s) => s.startsWith('COMPILATION_CACHE_CAS_PATH='))).toBe(true)

      await writeFile(join(root, 'app.json'), JSON.stringify({ name: 'TestApp', ios: { compilationCache: false } }))
      await start(root)
      const disabledArgs = calls.at(-1)!
      expect(disabledArgs).not.toContain('--ios-build-setting')
      expect(disabledArgs).not.toContain('COMPILATION_CACHE_ENABLE_CACHING=YES')
    } finally {
      ;(Bun as any).spawn = originalSpawn
      await rm(root, { recursive: true, force: true })
    }
  })

  test('buildIOSApp passes cache settings to xcodebuild query by default and omits them when disabled', async () => {
    const root = await mkdtemp(join(tmpdir(), 'nitro-cache-build-'))
    const spawnCalls: string[][] = []
    const runCalls: string[][] = []
    const originalSpawn = Bun.spawn
    const runModule = await import('./run')
    const runMock = mock(async (args: string[]) => {
      runCalls.push(args)
      return ''
    })
    ;(runModule as any).run = runMock
    ;(Bun as any).spawn = ((args: string[]) => {
      spawnCalls.push(args)
      const payload = JSON.stringify([{ target: 'NitroUI', buildSettings: {
        PRODUCT_TYPE: 'com.apple.product-type.application',
        PRODUCT_BUNDLE_IDENTIFIER: 'com.example.app',
        TARGET_BUILD_DIR: resolve(root, 'Build/Products/Debug-iphonesimulator'),
        FULL_PRODUCT_NAME: 'NitroUI.app',
      } }])
      return { stdout: new Blob([payload]).stream(), exited: Promise.resolve(0) }
    }) as any
    try {
      const appDir = join(root, 'Build/Products/Debug-iphonesimulator/NitroUI.app')
      await mkdir(appDir, { recursive: true })
      await writeFile(join(appDir, 'Info.plist'), '')
      await mkdir(join(root, 'ios', 'NitroUI.xcodeproj'), { recursive: true })

      await writeFile(join(root, 'app.json'), JSON.stringify({ name: 'TestApp' }))
      const { buildIOSApp } = await import('./buildIOS')
      const enabled = await buildIOSApp({ root, release: false, device: 'SIM123', build: true })
      expect(enabled.bundleIdentifier).toBe('com.example.app')
      expect(runCalls[0]).toContain('COMPILATION_CACHE_ENABLE_CACHING=YES')
      expect(runCalls[0].some((s) => s.startsWith('COMPILATION_CACHE_CAS_PATH='))).toBe(true)
      expect(spawnCalls[0]).toContain('COMPILATION_CACHE_ENABLE_CACHING=YES')
      expect(spawnCalls[0].some((s) => s.startsWith('COMPILATION_CACHE_CAS_PATH='))).toBe(true)

      runCalls.length = 0
      spawnCalls.length = 0
      await writeFile(join(root, 'app.json'), JSON.stringify({ name: 'TestApp', ios: { compilationCache: false } }))
      await buildIOSApp({ root, release: false, device: 'SIM123', build: true })
      expect(runCalls[0]).not.toContain('COMPILATION_CACHE_ENABLE_CACHING=YES')
      expect(runCalls[0].some((s) => s.startsWith('COMPILATION_CACHE_CAS_PATH='))).toBe(false)
      expect(spawnCalls[0]).not.toContain('COMPILATION_CACHE_ENABLE_CACHING=YES')
      expect(spawnCalls[0].some((s) => s.startsWith('COMPILATION_CACHE_CAS_PATH='))).toBe(false)
    } finally {
      ;(Bun as any).spawn = originalSpawn
      await rm(root, { recursive: true, force: true })
    }
  })
})
