import { describe, expect, mock, test } from 'bun:test'

mock.module('nitro-ui-swiftui', () => ({
  createSwiftUITree: (element: unknown) => ({ fakeTree: element }),
}))

const { defineWidget } = await import('../src/defineWidget')

const context = { family: 'systemSmall', size: { width: 100, height: 100 }, isPreview: false } as any

function widget(entries: Array<{ date: Date; data: string; url?: string }>, refresh: any = 'atEnd') {
  return defineWidget<string>({
    kind: 'AgendaKind',
    displayName: 'Agenda',
    description: 'd',
    families: ['systemSmall'] as any,
    placeholder: 'placeholder',
    timeline: () => ({ entries, refresh }),
    render: (data: string) => ({ rendered: data }) as any,
  })
}

describe('defineWidget entry url', () => {
  test('absolute custom-scheme url is passed through', async () => {
    const t: any = await widget([{ date: new Date(1000), data: 'a', url: 'myapp://events/42' }]).timeline(context)
    console.log('custom-scheme result url =', JSON.stringify(t.entries[0].url))
    expect(t.entries[0].url).toBe('myapp://events/42')
    expect(t.entries[0].date).toBe(1000)
    expect(t.reloadPolicy).toBe('atEnd')
  })

  test('https and mailto (no //) are accepted', async () => {
    const t: any = await widget([
      { date: new Date(1), data: 'a', url: 'https://example.com/x?y=1' },
      { date: new Date(2), data: 'b', url: 'mailto:someone@example.com' },
    ]).timeline(context)
    expect(t.entries.map((e: any) => e.url)).toEqual(['https://example.com/x?y=1', 'mailto:someone@example.com'])
  })

  test('omitted url stays undefined', async () => {
    const t: any = await widget([{ date: new Date(5), data: 'a' }]).timeline(context)
    expect(t.entries[0].url).toBeUndefined()
  })

  test('relative url rejects naming the kind', async () => {
    let message = ''
    try {
      await widget([{ date: new Date(5), data: 'a', url: '/events/42' }]).timeline(context)
    } catch (e) {
      message = String((e as Error).message)
    }
    console.log('relative url error =', JSON.stringify(message))
    expect(message).toContain('AgendaKind')
    expect(message).toContain('/events/42')
    expect(message).toContain('no scheme')
  })

  test('empty url rejects', async () => {
    await expect(widget([{ date: new Date(5), data: 'a', url: '' }]).timeline(context)).rejects.toThrow('no scheme')
  })

  test('one bad url fails the whole timeline, not just that entry', async () => {
    await expect(
      widget([
        { date: new Date(1), data: 'ok', url: 'myapp://ok' },
        { date: new Date(2), data: 'bad', url: 'events/2' },
      ]).timeline(context),
    ).rejects.toThrow('AgendaKind')
  })

  test('Date refresh still maps to after policy', async () => {
    const t: any = await widget([{ date: new Date(1), data: 'a', url: 'myapp://x' }], new Date(9999)).timeline(context)
    expect(t.reloadPolicy).toBe('after')
    expect(t.reloadDate).toBe(9999)
  })
})
