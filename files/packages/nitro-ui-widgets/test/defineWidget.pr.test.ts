import { describe, expect, mock, test } from 'bun:test'

const rendered: unknown[] = []
mock.module('nitro-ui-swiftui', () => ({
  createSwiftUITree: (element: unknown) => {
    rendered.push(element)
    return { __tree: element }
  },
}))

const { defineWidget } = await import('../src/defineWidget')

const context = { family: 'small', size: { width: 100, height: 100 }, isPreview: false } as any

function widget(entries: Array<{ date: Date; data: string; url?: string }>, refresh: any = 'atEnd') {
  return defineWidget<string>({
    kind: 'Agenda',
    displayName: 'Agenda',
    description: 'd',
    families: ['small'],
    placeholder: 'ph',
    timeline: async () => ({ entries, refresh }),
    render: (data) => ({ type: 'Text', data }) as any,
  })
}

describe('defineWidget entry url', () => {
  test('absolute custom-scheme url passes through', async () => {
    const t = await widget([{ date: new Date(1000), data: 'a', url: 'myapp://events/42' }]).timeline(context)
    console.log('custom:', JSON.stringify(t))
    expect(t.entries[0].url).toBe('myapp://events/42')
    expect(t.entries[0].date).toBe(1000)
    expect(t.reloadPolicy).toBe('atEnd')
  })

  test('https url and mixed entries (with/without url)', async () => {
    const t = await widget([
      { date: new Date(1), data: 'a', url: 'https://example.com/x?y=1' },
      { date: new Date(2), data: 'b' },
    ], new Date(5000)).timeline(context)
    expect(t.entries[0].url).toBe('https://example.com/x?y=1')
    expect(t.entries[1].url).toBeUndefined()
    expect(t.reloadPolicy).toBe('after')
    expect(t.reloadDate).toBe(5000)
  })

  test('no url gives undefined', async () => {
    const t = await widget([{ date: new Date(1), data: 'a' }]).timeline(context)
    expect(t.entries[0].url).toBeUndefined()
  })

  for (const bad of ['/events/42', 'events/42', ' myapp://x', '', '42:foo', '//host/path']) {
    test(`rejects scheme-less url ${JSON.stringify(bad)}`, async () => {
      let error: unknown
      try {
        await widget([{ date: new Date(1), data: 'a', url: bad }]).timeline(context)
      } catch (e) {
        error = e
      }
      console.log(`bad ${JSON.stringify(bad)} ->`, error instanceof Error ? error.message : String(error))
      expect(error).toBeInstanceOf(Error)
      expect((error as Error).message).toContain('Agenda')
      expect((error as Error).message).toContain(JSON.stringify(bad))
    })
  }

  test('placeholder still renders placeholder data', () => {
    const w = widget([])
    const tree: any = w.placeholder(context)
    expect(tree.__tree.data).toBe('ph')
  })
})
