import { expect, test, mock } from 'bun:test'

test('buildIOS forwards extra xcodebuild NAME=value settings before build', async () => {
  const runModule = await import('../src/run')
  const calls: string[][] = []
  ;(runModule as any).run = mock(async (args: string[]) => {
    calls.push(args)
    if (args.join(' ').includes('simctl list devices')) {
      return JSON.stringify({ devices: { runtime: [{ name: 'iPhone 16', udid: 'SIM123', state: 'Booted' }] } })
    }
    return ''
  })

  const { buildIOS } = await import('../src/ios/build')
  const result = await buildIOS('test/fixtures/app.tsx', {
    project: '/tmp/NitroUI.xcodeproj',
    scheme: 'NitroUI',
    buildSettings: ['COMPILATION_CACHE_ENABLE_CACHING=YES', 'COMPILATION_CACHE_CAS_PATH=/tmp/cache'],
  }, new AbortController().signal)

  expect(result.udid).toBe('SIM123')
  const buildCall = calls.find((args) => args[0] === 'xcrun' && args[1] === 'xcodebuild')
  expect(buildCall).toBeDefined()
  const buildIndex = buildCall!.indexOf('build')
  expect(buildCall!.slice(Math.max(0, buildIndex - 3), buildIndex)).toEqual([
    '-derivedDataPath',
    expect.any(String),
    'COMPILATION_CACHE_ENABLE_CACHING=YES',
  ])
  expect(buildCall![buildIndex - 1]).toBe('COMPILATION_CACHE_CAS_PATH=/tmp/cache')
})
