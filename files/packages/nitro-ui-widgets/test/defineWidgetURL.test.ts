import { expect, mock, test } from 'bun:test'

const rendered: unknown[] = []
mock.module('nitro-ui-swiftui', () => ({
  createSwiftUITree: (element: unknown) => {
    rendered.push(element)
    return { fakeTree: element }
  },
}))

const { defineWidget } = await import('../src/defineWidget')

const ctx = { family: 'small', size: { width: 100, height: 100 }, isPreview: false } as any

function widget(entries: Array<{ date: Date; data: string; url?: string }>, refresh: any = 'atEnd') {
  return defineWidget<string>({
    kind: 'AgendaKind',
    displayName: 'Agenda',
    description: 'd',
    families: ['small'],
    placeholder: 'p',
    timeline: async () => ({ entries, refresh }),
    render: (data) => ({ text: data }) as any,
  })
}

test('absolute URLs pass through unchanged', async () => {
  const t = await widget([
    { date: new Date(1000), data: 'a', url: 'myapp://events/42' },
    { date: new Date(2000), data: 'b', url: 'https://example.com/x?y=1' },
    { date: new Date(3000), data: 'c', url: 'myapp:opaque' },
  ]).timeline(ctx)
  expect(t.entries.map((e: any) => e.url)).toEqual(['myapp://events/42', 'https://example.com/x?y=1', 'myapp:opaque'])
  expect(t.entries.map((e: any) => e.date)).toEqual([1000, 2000, 3000])
  expect(t.reloadPolicy).toBe('atEnd')
})

test('entries without a url keep url undefined', async () => {
  const t = await widget([{ date: new Date(1000), data: 'a' }]).timeline(ctx)
  expect(t.entries.length).toBe(1)
  expect((t.entries[0] as any).url).toBeUndefined()
  expect((t.entries[0] as any).view).toEqual({ fakeTree: { text: 'a' } })
})

for (const bad of ['/events/1', 'events/1', '', '://x', '1app://x']) {
  test(`rejects scheme-less URL ${JSON.stringify(bad)} naming the kind`, async () => {
    await expect(widget([{ date: new Date(1000), data: 'a', url: bad }]).timeline(ctx)).rejects.toThrow('AgendaKind')
  })
}

test('one bad URL fails the whole timeline', async () => {
  const p = widget([
    { date: new Date(1000), data: 'a', url: 'myapp://ok' },
    { date: new Date(2000), data: 'b', url: 'relative/path' },
  ]).timeline(ctx)
  await expect(p).rejects.toThrow('has no scheme')
})

test('refresh date maps to after with reloadDate', async () => {
  const t = await widget([{ date: new Date(1000), data: 'a', url: 'myapp://x' }], new Date(5000)).timeline(ctx)
  expect(t.reloadPolicy).toBe('after')
  expect(t.reloadDate).toBe(5000)
})
