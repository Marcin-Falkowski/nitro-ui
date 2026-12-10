import { expect, test } from 'bun:test'
import { mkdtemp, writeFile, mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readWidgetDeclarations, widgetsSwiftSource } from '../src/widgets'

const evidence = process.env.EVIDENCE_DIR ?? tmpdir()

async function declare(name: string, body: string) {
  const dir = await mkdtemp(join(tmpdir(), 'nui-widget-'))
  const file = join(dir, `${name}.widget.tsx`)
  await writeFile(file, `import { defineWidget } from 'nitro-ui-widgets'\nexport default defineWidget({\n${body}\n  placeholder: {},\n  timeline: () => ({ entries: [], refresh: 'never' }),\n  render: () => null,\n})\n`)
  return readWidgetDeclarations([file])
}

async function attempt(name: string, body: string): Promise<{ threw: string | undefined; source: string }> {
  try {
    const source = widgetsSwiftSource(await declare(name, body))
    await mkdir(evidence, { recursive: true })
    await writeFile(join(evidence, `${name}.swift`), source)
    return { threw: undefined, source }
  } catch (error) {
    return { threw: String(error).slice(0, 300), source: '' }
  }
}

test('full feature widget generates expected Swift', async () => {
  const { threw, source } = await attempt('demo', `
  kind: 'demo', displayName: 'Demo', description: 'Demo widget', families: ['small'],
  backgroundGradient: { colors: ['#ff0000', '#0000ff'], stops: [0, 1], kind: 'radial', direction: 'diagonal' },
  contentMarginsDisabled: true, containerBackgroundRemovable: false, push: true,
  parameters: [
    { name: 'topics', title: 'Topics', type: 'enumArray', options: [{ value: 'a', title: 'A' }, { value: 'b', title: 'B' }], default: ['b'] },
    { name: 'when', title: 'When', type: 'date' },
    { name: 'link', title: 'Link', type: 'url' },
    { name: 'count', title: 'Count', type: 'number', default: 1 },
  ],
  recommendations: [{ description: 'Only A', configuration: { topics: ['a'], when: '2026-01-01T00:00:00Z', link: 'https://example.com', count: 3 } }],`)
  console.log('full: threw =', threw)
  expect(threw).toBeUndefined()
  for (const needle of [
    '@Parameter(title: "Topics", default: [.option1])\n  public var topics: [DemoWidgetTopicsOption]',
    'public var when: Date?',
    'public var link: URL?',
    'intent.topics = [.option0]',
    'intent.when = ISO8601DateFormatter().date(from: "2026-01-01T00:00:00Z")',
    'intent.link = URL(string: "https://example.com")',
    'intent.count = 3',
    'public static var nitroRecommendations: [AppIntentRecommendation<Self>]',
    'backgroundGradient: NitroWidgetBackgroundGradient(colors: ["#ff0000", "#0000ff"], stops: [0, 1], kind: "radial", direction: "diagonal")',
    'containerBackgroundRemovable: false',
    '.contentMarginsDisabled()',
    '.nitroWidgetPushHandler()',
  ]) {
    if (!source.includes(needle)) console.log('MISSING:', JSON.stringify(needle))
    expect(source).toContain(needle)
  }
  expect(source.split('.nitroWidgetPushHandler()').length - 1).toBe(2)
})

test('recommendations on a widget without parameters are rejected or emitted, not silently dropped', async () => {
  const { threw, source } = await attempt('noparams', `
  kind: 'noparams', displayName: 'NoParams', description: 'd', families: ['small'],
  recommendations: [{ description: 'RecommendedNoParams', configuration: {} }],`)
  console.log('noparams: threw =', threw, '| source mentions recommendation:', source.includes('RecommendedNoParams'), '| has AppIntentRecommendation:', source.includes('AppIntentRecommendation'))
  expect(threw !== undefined || source.includes('RecommendedNoParams')).toBe(true)
})

test('recommendation values that do not match parameters are rejected', async () => {
  const { threw, source } = await attempt('mismatch', `
  kind: 'mismatch', displayName: 'Mismatch', description: 'd', families: ['small'],
  parameters: [
    { name: 'mode', title: 'Mode', type: 'enum', options: [{ value: 'x', title: 'X' }] },
    { name: 'count', title: 'Count', type: 'number', default: 1 },
  ],
  recommendations: [{ description: 'Bad', configuration: { mode: 'zzz', count: 'three', ghost: 1 } }],`)
  const block = source.slice(source.indexOf('nitroRecommendations'), source.indexOf('nitroRecommendations') + 260)
  console.log('mismatch: threw =', threw, '\n--- generated recommendation block ---\n' + block)
  expect(threw).toBeDefined()
})

test('an unparseable date default is rejected', async () => {
  const { threw } = await attempt('baddate', `
  kind: 'baddate', displayName: 'BadDate', description: 'd', families: ['small'],
  parameters: [{ name: 'when', title: 'When', type: 'date', default: 'not-a-date' }],`)
  console.log('baddate: threw =', threw)
  expect(threw).toBeDefined()
})
