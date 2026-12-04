import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Reproducer for margelo/nitro-ui#1149.
// There is no native test target for TextInput that runs off-device, so this inspects the native
// `didChange()` implementations: the text-listener emit must be gated on the text value only.
// A marked-range-only change must reach selection listeners, never text listeners.
// NOTE: this test is EXPECTED TO FAIL on main until the fix lands.
const root = resolve(import.meta.dir, '..')
const sources = {
  ios: 'Sources/NitroUIRenderer/Components/TextInput/HybridTextInput.swift',
  android: 'android/src/main/java/com/margelo/nitro/renderer/HybridTextInput.kt',
}

function textListenerCondition(source: string, listeners: 'listeners' | 'textListeners'): string {
  const lines = source.split('\n')
  const emitIndex = lines.findIndex((line) => line.includes(`${listeners}`) && /emit\(|toList\(|Array\(/.test(line))
  expect(emitIndex).toBeGreaterThan(0)
  // The `if (...) {` guarding the emit is the closest preceding `if` line.
  for (let i = emitIndex; i >= 0; i--) {
    if (/^\s*if\b/.test(lines[i]!)) return lines[i]!
  }
  throw new Error('No guarding condition found')
}

for (const [platform, path] of Object.entries(sources)) {
  test(`${platform}: text listeners do not fire for marked-range-only changes`, () => {
    const source = readFileSync(resolve(root, path), 'utf8')
    const condition = textListenerCondition(source, platform === 'ios' ? 'listeners' : 'textListeners')
    expect(condition).not.toMatch(/marked/i)
    expect(condition).toMatch(/\.text\s*!=/)
  })
}
