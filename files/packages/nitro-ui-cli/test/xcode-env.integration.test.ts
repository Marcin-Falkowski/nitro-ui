import { describe, expect, test, spyOn, afterEach } from 'bun:test'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import * as bundler from 'nitro-ui-bundler'
import * as release from 'nitro-ui-bundler/release'
import { xcconfigEnvSettings } from '../src/env'
import { bundleApp } from '../src/bundleApp'

afterEach(() => {
  spyOn(console, 'warn').mockRestore?.()
})

describe('iOS env integration', () => {
  test('xcconfigEnvSettings formats release/debug/public values for Xcode', async () => {
    const root = await mkdtemp(join(tmpdir(), 'nitro-xcconfig-'))
    try {
      await writeFile(join(root, '.env'), [
        'NITRO_PUBLIC_SHARED=base',
        'NITRO_PUBLIC_URL=https://base.example.com',
        'NITRO_PUBLIC_ONLY_PROD=prod-only',
      ].join('\n'))
      await writeFile(join(root, '.env.production'), [
        'NITRO_PUBLIC_SHARED=prod',
        'NITRO_PUBLIC_URL=https://api.example.com',
        'NITRO_PUBLIC_ONLY_PROD=prod-only',
        'NITRO_PUBLIC_SKIP_DOLLAR=price$1',
      ].join('\n'))
      await writeFile(join(root, '.env.development'), [
        'NITRO_PUBLIC_SHARED=dev',
        'NITRO_PUBLIC_URL=https://dev.example.com',
        'NITRO_PUBLIC_ONLY_DEV=dev-only',
        'NITRO_PUBLIC_SKIP_DOLLAR=price$2',
      ].join('\n'))

      const warn = spyOn(console, 'warn').mockImplementation(() => {})
      const settings = xcconfigEnvSettings(root, undefined)

      expect(settings).toEqual([
        'NITRO_ENV_FILE = ',
        'NITRO_PUBLIC_SHARED = prod',
        'NITRO_PUBLIC_URL = https:/$()/api.example.com',
        'NITRO_PUBLIC_ONLY_PROD = prod-only',
        'NITRO_PUBLIC_SHARED[config=Debug] = dev',
        'NITRO_PUBLIC_URL[config=Debug] = https:/$()/dev.example.com',
        'NITRO_PUBLIC_ONLY_DEV[config=Debug] = dev-only',
        'NITRO_PUBLIC_ONLY_PROD[config=Debug] =',
      ])
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('NITRO_PUBLIC_SKIP_DOLLAR contains $ or a line break'))
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  test('bundleApp --xcode uses NITRO_ENV_FILE when CLI envFile is absent and CLI flag overrides it', async () => {
    const root = await mkdtemp(join(tmpdir(), 'nitro-bundle-'))
    const out = await mkdtemp(join(tmpdir(), 'nitro-build-'))
    const derived = await mkdtemp(join(tmpdir(), 'nitro-derived-'))
    try {
      await mkdir(join(root, 'src'), { recursive: true })
      await writeFile(join(root, 'app.json'), JSON.stringify({
        name: 'TestApp',
        entry: './src/index.ts',
        ios: { project: './ios' },
        android: { project: './android' },
      }))
      await writeFile(join(root, 'src/index.ts'), 'console.log("hello")\n')

      const bundleSpy = spyOn(bundler, 'bundle').mockResolvedValue(undefined as never)
      const frameworkSpy = spyOn(release, 'bundleStaticFramework').mockResolvedValue(undefined as never)

      process.env.TARGET_BUILD_DIR = out
      process.env.UNLOCALIZED_RESOURCES_FOLDER_PATH = 'Resources'
      process.env.DERIVED_FILE_DIR = derived
      process.env.CONFIGURATION = 'Debug'
      process.env.NITRO_ENV_FILE = '.env.selected'

      await bundleApp({
        root,
        release: false,
        output: undefined,
        entry: './src/index.ts',
        assetCatalog: undefined,
        androidAssetsDirectory: undefined,
        platform: undefined,
        xcode: true,
        envFile: undefined,
      })
      expect(bundleSpy).toHaveBeenCalledWith(
        join(root, 'src/index.ts'),
        join(out, 'Resources', 'main.js'),
        expect.objectContaining({ platform: 'ios', envFile: '.env.selected' }),
      )
      expect(frameworkSpy).not.toHaveBeenCalled()

      process.env.CONFIGURATION = 'Release'
      await bundleApp({
        root,
        release: true,
        output: undefined,
        entry: './src/index.ts',
        assetCatalog: undefined,
        androidAssetsDirectory: undefined,
        platform: undefined,
        xcode: true,
        envFile: '.env.override',
      })
      expect(frameworkSpy).toHaveBeenCalledWith(
        join(root, 'src/index.ts'),
        join(out, 'Resources', 'main.hbc'),
        join(derived, 'NitroUIFramework.c'),
        join(derived, 'NitroUIImages.xcassets'),
        'ios',
        '.env.override',
      )
    } finally {
      delete process.env.TARGET_BUILD_DIR
      delete process.env.UNLOCALIZED_RESOURCES_FOLDER_PATH
      delete process.env.DERIVED_FILE_DIR
      delete process.env.CONFIGURATION
      delete process.env.NITRO_ENV_FILE
      await rm(root, { recursive: true, force: true })
      await rm(out, { recursive: true, force: true })
      await rm(derived, { recursive: true, force: true })
    }
  })
})
