import { describe, expect, mock, test } from 'bun:test'

mock.module('nitro-ui-swiftui', () => ({
  createSwiftUITree: (element: unknown) => ({ fakeTree: element }),
}))

const { defineWidget } = await import('../src/defineWidget')

const context = { family: 'systemSmall', size: { width: 100, height: 100 }, isPreview: false } as any

function widget(urls: Array<string | undefined | 'OMIT'>) {
  return defineWidget<number>({
    kind: 'Agenda',
    displayName: 'Agenda',
    description: 'd',
    families: ['systemSmall'] as any,
    placeholder: 0,
    timeline: () => ({
      entries: urls.map((url, i) => (url === 'OMIT' ? { date: new Date(1000 * (i + 1)), data: i } : { date: new Date(1000 * (i + 1)), data: i, url })),
      refresh: 'atEnd' as const,
    }),
    render: (data: number) => ({ rendered: data }) as any,
  })
}

describe('entry url', () => {
  test('omitted url stays undefined', async () => {
    const t: any = await widget(['OMIT']).timeline(context)
    expect(t.entries.length).toBe(1)
    expect(t.entries[0].url).toBeUndefined()
    expect(t.entries[0].date).toBe(1000)
    expect(t.reloadPolicy).toBe('atEnd')
  })
  test('explicit undefined url stays undefined', async () => {
    const t: any = await widget([undefined]).timeline(context)
    expect(t.entries[0].url).toBeUndefined()
  })
  for (const good of ['myapp://events/42', 'https://example.com/a?b=c#d', 'mailto:a@b.c', 'my-app+x.y://p']) {
    test(`absolute url passes through: ${good}`, async () => {
      const t: any = await widget([good]).timeline(context)
      expect(t.entries[0].url).toBe(good)
    })
  }
  for (const bad of ['/events/42', 'events/42', '', '://x', '1app://x', ' myapp://x']) {
    test(`url without scheme rejects naming the kind: ${JSON.stringify(bad)}`, async () => {
      let error: any
      try {
        await widget([bad]).timeline(context)
      } catch (e) {
        error = e
      }
      expect(error).toBeInstanceOf(Error)
      expect(String(error.message)).toContain('Agenda')
      expect(String(error.message)).toContain(`"${bad}"`)
    })
  }
  test('one bad url rejects the whole timeline', async () => {
    await expect(widget(['myapp://ok', 'relative/path', 'OMIT']).timeline(context)).rejects.toThrow('Agenda')
  })
  test('mixed entries keep per-entry urls', async () => {
    const t: any = await widget(['myapp://a', 'OMIT', 'myapp://c']).timeline(context)
    expect(t.entries.map((e: any) => e.url)).toEqual(['myapp://a', undefined, 'myapp://c'])
  })
})
