// Replaces only the interactive terminal module. Its stand-in records the root that dev.ts passes and calls the real Android launch helper with it, as pressing `a` does.
const stub = `
import { buildAndOpenAndroid } from './android/open'
import { appendFileSync } from 'node:fs'
export function startTerminal(root: string, ios: unknown, actions: { close(): Promise<void> }) {
  const out = process.env.FTEST_OUT!
  appendFileSync(out, 'startTerminal root=' + root + '\\n')
  const controller = new AbortController()
  buildAndOpenAndroid(root, controller.signal).then(
    () => appendFileSync(out, 'android ok\\n'),
    (e: any) => appendFileSync(out, 'android error=' + String((e && e.message) || e).split('\\n')[0] + '\\n'),
  ).finally(async () => {
    controller.abort()
    try { await actions.close() } catch {}
    process.exit(0)
  })
}
`
Bun.plugin({
  name: 'stub-terminal',
  setup(build) {
    build.onLoad({ filter: /packages\/bundler\/src\/terminal\.ts$/ }, () => ({ contents: stub, loader: 'ts' }))
  },
})
