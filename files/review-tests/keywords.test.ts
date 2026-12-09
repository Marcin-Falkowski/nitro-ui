import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { validateApplicationId } from '../packages/nitro-ui-cli/src/initializeAndroid.ts'

const javaFile = process.env.JAVA_KEYWORDS ?? ''
const java = readFileSync(javaFile, 'utf8').split('\n').map((s) => s.trim()).filter(Boolean)
const kotlinHard = ['as', 'break', 'class', 'continue', 'do', 'else', 'false', 'for', 'fun', 'if', 'in', 'interface', 'is', 'null', 'object', 'package', 'return', 'super', 'this', 'throw', 'true', 'try', 'typealias', 'typeof', 'val', 'var', 'when', 'while']
const mustReject = [...new Set([...java, ...kotlinHard])].filter((w) => /^[a-z][a-z0-9]*$/.test(w))
const mustAccept = ['myapp', 'switchboard', 'record', 'yield', 'sealed', 'permits', 'module', 'exports', 'open', 'data', 'value', 'inline', 'classic', 'funky', 'int2', 'variable']

test('java keyword list from JDK is non-trivial', () => {
  console.log(`java keywords from JDK: ${java.length}, must reject: ${mustReject.length}`)
  expect(java.length).toBeGreaterThan(45)
})

test('rejects every Java keyword/literal and Kotlin hard keyword', () => {
  const accepted: string[] = []
  for (const w of mustReject) {
    try { validateApplicationId(`com.example.${w}`); accepted.push(w) } catch (e) {
      expect(String((e as Error).message)).toContain(`"${w}"`)
    }
  }
  console.log(`wrongly accepted: ${JSON.stringify(accepted)}`)
  expect(accepted).toEqual([])
})

test('rejects keyword in non-last segment', () => {
  expect(() => validateApplicationId('com.switch.app')).toThrow(/switch/)
})

test('accepts soft/contextual and keyword-prefixed words', () => {
  const rejected: string[] = []
  for (const w of mustAccept) {
    try { validateApplicationId(`com.example.${w}`) } catch { rejected.push(w) }
  }
  console.log(`wrongly rejected: ${JSON.stringify(rejected)}`)
  expect(rejected).toEqual([])
})
