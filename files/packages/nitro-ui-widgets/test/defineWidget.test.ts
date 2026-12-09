import { describe, expect, mock, test } from 'bun:test'

mock.module('nitro-ui-swiftui', () => ({
  createSwiftUITree: (element: unknown) => ({ tree: element }),
}))

const { defineWidget } = await import('../src/defineWidget')

const context = { family: 'small', size: { width: 100, height: 100 }, isPreview: false } as any

function widget(entries: Array<{ date: Date; data: string; url?: string }>, refresh: any = 'atEnd') {
  return defineWidget<string>({
    kind: 'Agenda',
    displayName: 'Agenda',
    description: 'd',
    families: ['small'] as any,
    placeholder: 'p',
    timeline: async () => ({ entries, refresh }),
    render: (data: string) => ({ text: data }) as any,
  })
}

describe('defineWidget entry url', () => {
  test('absolute custom-scheme url passes through', async () => {
    const t: any = await widget([{ date: new Date(1000), data: 'a', url: 'myapp://events/42' }]).timeline(context)
    console.log('custom-scheme entry:', JSON.stringify(t.entries[0]))
    expect(t.entries[0].url).toBe('myapp://events/42')
    expect(t.entries[0].date).toBe(1000)
    expect(t.entries[0].view).toEqual({ tree: { text: 'a' } })
  })

  test('https url passes through', async () => {
    const t: any = await widget([{ date: new Date(0), data: 'a', url: 'https://example.com/x?y=1' }]).timeline(context)
    expect(t.entries[0].url).toBe('https://example.com/x?y=1')
  })

  test('no url leaves url undefined', async () => {
    const t: any = await widget([{ date: new Date(0), data: 'a' }]).timeline(context)
    expect(t.entries[0].url).toBeUndefined()
  })

  for (const bad of ['events/42', '/events/42', '', '42:abc']) {
    test(`url without scheme rejects: ${JSON.stringify(bad)}`, async () => {
      let error: any
      try {
        await widget([{ date: new Date(0), data: 'a', url: bad }]).timeline(context)
      } catch (e) {
        error = e
      }
      console.log(`reject ${JSON.stringify(bad)}:`, error?.message)
      expect(error).toBeInstanceOf(Error)
      expect(error.message).toContain('Agenda')
      expect(error.message).toContain('no scheme')
    })
  }

  test('mixed entries keep per-entry urls and refresh date', async () => {
    const t: any = await widget(
      [
        { date: new Date(0), data: 'a', url: 'myapp://a' },
        { date: new Date(5), data: 'b' },
      ],
      new Date(9000),
    ).timeline(context)
    expect(t.entries.map((e: any) => e.url)).toEqual(['myapp://a', undefined])
    expect(t.reloadPolicy).toBe('after')
    expect(t.reloadDate).toBe(9000)
  })
})
