import { expect, test } from 'bun:test'
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readWidgetDeclarations, widgetsSwiftSource } from '../src/widgets'

const evidence = process.env.EVIDENCE_DIR ?? mkdtempSync(join(tmpdir(), 'evidence-'))
mkdirSync(evidence, { recursive: true })

const widgetSource = `import { defineWidget } from 'nitro-ui-widgets'
export default defineWidget({
  kind: 'pr-test',
  displayName: 'PR Test',
  description: 'desc',
  families: ['small'],
  backgroundGradient: { colors: ['#ff0000', '#0000ff'], stops: [0, 1], kind: 'radial' },
  contentMarginsDisabled: true,
  containerBackgroundRemovable: false,
  push: true,
  parameters: [
    { name: 'when', title: 'When', type: 'date', default: '2026-12-25' },
    { name: 'link', title: 'Link', type: 'url' },
    { name: 'tags', title: 'Tags', type: 'enumArray', options: [{ value: 'a', title: 'A' }, { value: 'b', title: 'B' }], default: ['b'] },
    { name: 'count', title: 'Count', type: 'number', default: 3 },
  ],
  recommendations: [
    { description: 'Full', configuration: { when: '2026-12-25T09:00:00Z', tags: ['a', 'b'], count: 7, link: 'https://example.com/x' } },
    { description: 'Millis', configuration: { when: '2026-12-25T09:00:00.000Z' } },
    { description: 'DateOnly', configuration: { when: '2026-12-25' } },
  ],
  placeholder: {},
  timeline() { return { entries: [], refresh: 'never' } },
  render() { return null },
})
`

async function generate(): Promise<string> {
  const dir = mkdtempSync(join(tmpdir(), 'widgets-'))
  const file = join(dir, 'pr.widget.tsx')
  writeFileSync(file, widgetSource)
  const declarations = await readWidgetDeclarations([file])
  const swift = widgetsSwiftSource(declarations)
  writeFileSync(join(evidence, 'NitroUIWidgetBundle.generated.swift'), swift)
  return swift
}

test('generator emits new widget options', async () => {
  const swift = await generate()
  expect(swift).toContain('backgroundGradient: NitroWidgetBackgroundGradient(colors: ["#ff0000", "#0000ff"], stops: [0, 1], kind: "radial")')
  expect(swift).toContain('containerBackgroundRemovable: false')
  expect(swift).toContain('.contentMarginsDisabled()')
  expect(swift).toContain('.nitroWidgetPushHandler()')
  expect(swift).toContain('default: [.option1])')
  expect(swift).toContain('intent.tags = [.option0, .option1]')
  expect(swift).toContain('intent.count = 7')
  expect(swift).toContain('intent.link = URL(string: "https://example.com/x")')
  expect(swift).toContain('public static var nitroRecommendations')
  console.log('GENERATION_OK')
})

test('generated date recommendation expressions parse every date JS accepts', async () => {
  const swift = await generate()
  const exprs = [...swift.matchAll(/intent\.when = (.+)$/gm)].map((m) => m[1]!)
  expect(exprs.length).toBe(3)
  const lines = exprs.map((expr, i) => `let v${i}: Date? = ${expr}\nprint("EXPR ${i}: " + ${JSON.stringify(expr).replace(/\\\\/g, '\\\\')}.description + " -> " + (v${i}.map { ISO8601DateFormatter().string(from: $0) } ?? "nil"))`)
  const script = `import Foundation\n${lines.join('\n')}\n`
  const scriptPath = join(evidence, 'dates.swift')
  writeFileSync(scriptPath, script)
  const proc = Bun.spawnSync(['xcrun', 'swift', scriptPath])
  const out = proc.stdout.toString()
  console.log(out)
  if (proc.exitCode !== 0) console.log(proc.stderr.toString().slice(0, 2000))
  expect(proc.exitCode).toBe(0)
  const results = out.trim().split('\n')
  const inputs = ['2026-12-25T09:00:00Z', '2026-12-25T09:00:00.000Z', '2026-12-25']
  for (const input of inputs) console.log(`JS new Date(${input}) valid=${Number.isNaN(new Date(input).getTime()) === false}`)
  for (const line of results) expect(line.endsWith('-> nil')).toBe(false)
}, 300000)
