import { expect, test } from 'bun:test'
import { runInNewContext } from 'node:vm'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { dev } from 'rolldown/experimental'

const modules: Record<string, string> = {
  'react-nitro-runtime': '',
  'react-nitro-core': "export const Platform = { OS: 'ios' }",
  'react-nitro-dev': 'export const { DevBundles, DevErrors, DevLoadingView, DevMenu, DevToast } = globalThis.clientTest.hybrids',
  'react-nitro-networking': 'export const WebSocket = globalThis.clientTest.WebSocket',
  'react-nitro-renderer/hybrids': 'export const Application = globalThis.clientTest.Application',
  './errors': 'export const installErrors = globalThis.clientTest.installErrors',
  './hmr': 'export const createHMR = globalThis.clientTest.createHMR',
}
const build = await Bun.build({
  entrypoints: [new URL('../src/client/index.ts', import.meta.url).pathname],
  format: 'iife',
  plugins: [{
    name: 'client-test',
    setup(builder) {
      builder.onResolve({ filter: /.*/ }, ({ path }) =>
        path in modules ? { path, namespace: 'client-test' } : undefined,
      )
      builder.onLoad({ filter: /.*/, namespace: 'client-test' }, ({ path }) => ({
        contents: modules[path]!, loader: 'js',
      }))
    },
  }],
})
if (build.success === false) throw new Error(build.logs.join('\n'))
const client = await build.outputs[0]!.text()
const server = 'http://localhost:8081'

function launch({ serverURL = server, saved = false, hasAppBundle = true, bundleID }: { serverURL?: string, saved?: boolean, hasAppBundle?: boolean, bundleID?: string } = {}) {
  const sockets: ReturnType<typeof createSocket>[] = []
  const timers = new Set<() => void>()
  const ui = {
    reloads: 0,
    menuConnected: false,
  }
  const toast = { show() {}, hide() {} }
  const bundles = {
    getServerURL: () => serverURL,
    isSavedBundle: () => saved,
    hasAppBundle: () => hasAppBundle,
    showLauncher() {},
    hideLauncher() {},
    openAfterRestart() {},
  }
  const hybrids = {
    DevToast: toast,
    DevBundles: bundles,
    DevLoadingView: { showRefresh() {}, showReload() {}, hide() {} },
    DevErrors: {
      setOnReload() {},
      showBuildError() {},
      hideBuildError() {},
      hide() {},
    },
    DevMenu: {
      setOnSwitchServer() {},
      setConnected(connected: boolean) { ui.menuConnected = connected },
      toggle() {},
      hide() {},
    },
  }
  runInNewContext(client, {
    clientTest: {
      hybrids,
      WebSocket: function () { const socket = createSocket(); sockets.push(socket); return socket },
      Application: { reloadRuntime() { ui.reloads++ } },
      installErrors: () => () => {},
      createHMR: () => () => true,
    },
    __REACT_DEVTOOLS_GLOBAL_HOOK__: { onCommitFiberRoot() {} },
    __rolldown_runtime__: { clientId: '' },
    __nitroBundleID: bundleID,
    setTimeout(callback: () => void) { timers.add(callback); return callback },
    clearTimeout(callback: () => void) { timers.delete(callback) },
    console,
  })
  return { ui, sockets }
}

function createSocket() {
  const messages = new Set<(message: string) => void>()
  const closed = new Set<() => void>()
  return {
    send: async () => {},
    close() {},
    addOnMessageReceivedListener(listener: (message: string) => void) {
      messages.add(listener)
      return { remove() { messages.delete(listener) } }
    },
    addOnClosedListener(listener: () => void) {
      closed.add(listener)
      return { remove() { closed.delete(listener) } }
    },
    fail() { [...closed].forEach((listener) => listener()) },
    receive(message: object) { messages.forEach((listener) => listener(JSON.stringify(message))) },
  }
}

test('saved bundle keeps running when Connected reports the same bundleID', () => {
  const app = launch({ saved: true, bundleID: 'same-id' })
  app.sockets[0]!.receive({ type: 'Connected', clientId: 'test', bundleID: 'same-id' })

  expect(app.ui.reloads).toBe(0)
  expect(app.ui.menuConnected).toBe(true)
})

test('saved bundle reloads when Connected reports a different bundleID', () => {
  const app = launch({ saved: true, bundleID: 'saved-id' })
  app.sockets[0]!.receive({ type: 'Connected', clientId: 'test', bundleID: 'server-id' })

  expect(app.ui.reloads).toBe(1)
})

test('saved bundle from an older server still reloads when Connected has no bundleID', () => {
  const app = launch({ saved: true, bundleID: undefined })
  app.sockets[0]!.receive({ type: 'Connected', clientId: 'test' })

  expect(app.ui.reloads).toBe(1)
})

test('bundleID changes with full-bundle code and clears on build failure', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'react-nitro-bundle-id-'))
  const entry = join(directory, 'entry.ts')
  const moduleFile = join(directory, 'value.ts')
  const clientID = createHash('sha256').update('dev-client-code').digest('hex')
  const ids: Array<string | undefined> = []
  const outputs: string[] = []

  await writeFile(moduleFile, "export const value = 'before'\n")
  await writeFile(entry, "import { value } from './value'\nconsole.log(value)\n")

  const engine = await dev({
    input: entry,
    preserveEntrySignatures: false,
    experimental: { devMode: { implement: '', lazy: false } },
  }, { file: 'app.js', format: 'esm', codeSplitting: false }, {
    watch: { skipWrite: true, watcher: { usePolling: true, pollInterval: 50 } },
    async onOutput(result) {
      if (result instanceof Error) {
        ids.push(undefined)
        return
      }
      const chunk = result.output[0]
      const code = chunk?.code
      if (code == null) throw new Error('missing output code')
      outputs.push(code)
      ids.push(createHash('sha256').update(clientID).update('\0').update(code).digest('hex'))
    },
  })

  try {
    await engine.run()
    await engine.ensureLatestBuildOutput()
    expect(ids.at(-1)).toBeDefined()
    const firstID = ids.at(-1)

    await writeFile(moduleFile, "export const value = 'after'\n")
    await engine.ensureLatestBuildOutput()
    const secondID = ids.at(-1)
    expect(secondID).toBeDefined()
    expect(secondID).not.toBe(firstID)

    await writeFile(moduleFile, "export const value = \n")
    await Bun.sleep(300)
    expect(ids.at(-1)).toBeUndefined()
  } finally {
    await engine.close()
    await rm(directory, { recursive: true, force: true })
  }
}, 15000)
