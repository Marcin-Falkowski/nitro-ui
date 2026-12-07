import { expect, test } from 'bun:test'
import { bundleApp } from '../../nitro-ui-cli/src/bundleApp'
import { resolve } from 'node:path'

const root = resolve(import.meta.dir, '../../example/example-app')

test('rejects --sourcemap-output without release static framework bundling', async () => {
  await expect(bundleApp({
    root,
    release: false,
    output: 'out.js',
    entry: './src/App.tsx',
    assetCatalog: undefined,
    androidAssetsDirectory: undefined,
    staticFrameworkOutput: undefined,
    sourceMapOutput: 'out.map',
    platform: 'android',
    xcode: false,
  })).rejects.toThrow('--sourcemap-output requires a Release bundle with --static-framework-output.')
})
