import { expect, test } from 'bun:test'
import { bundleApp } from '../../nitro-ui-cli/src/bundleApp'

const root = import.meta.dir

test('rejects --sourcemap-output without release static framework bundling', async () => {
  await expect(bundleApp({
    root,
    release: false,
    output: 'out.js',
    entry: './fixtures/app.tsx',
    assetCatalog: undefined,
    androidAssetsDirectory: undefined,
    staticFrameworkOutput: undefined,
    sourceMapOutput: 'out.map',
    platform: 'android',
    xcode: false,
  })).rejects.toThrow('--sourcemap-output requires a Release bundle with --static-framework-output.')
})
