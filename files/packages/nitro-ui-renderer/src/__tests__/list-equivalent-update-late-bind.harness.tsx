import { createRef } from 'react'
import { expect, it, render, waitFor } from 'nitro-ui-harness'
import { createListDataSource, List, Text, type ListItem, type ListRenderers, type ViewDefinitionMap } from 'nitro-ui-renderer'

type Rows = { row: { title: string; revision: number } }

function makeRows(revision: number): ListItem<Rows>[] {
  return Array.from({ length: 200 }, (_, index) => ({
    type: 'row',
    key: String(index),
    height: 48,
    data: { title: `Row ${index} rev ${revision}`, revision },
  }))
}

it('binds refreshed payloads for rows that mount after an equivalent replace', async () => {
  const firstLabel = createRef<ViewDefinitionMap['Text']['view']>()
  const targetLabel = createRef<ViewDefinitionMap['Text']['view']>()
  const source = createListDataSource<Rows>({
    isContentEqualByType: {
      row: (previous, next) => previous.data.title.split(' rev ')[0] === next.data.title.split(' rev ')[0],
    },
  })
  source.replaceData(makeRows(0))

  const renderers: ListRenderers<Rows> = {
    row: ({ item, index }) => (
      <Text ref={index === 0 ? firstLabel : index === 120 ? targetLabel : undefined}>{item.data.title}</Text>
    ),
  }

  await render(
    <List
      dataSource={source}
      renderers={renderers}
      layout={{ width: 320, height: 240 }}
    />,
  )

  await waitFor(() => {
    const view = firstLabel.current
    if (view === null || view.parent === undefined) throw new Error('first row not mounted')
    expect(view.text).toBe('Row 0 rev 0')
  })

  source.replaceData(makeRows(1))

  await waitFor(() => {
    const current = source.getItem(120)
    expect(current.data.revision).toBe(1)
  })

  await render(
    <List
      dataSource={source}
      renderers={renderers}
      layout={{ width: 320, height: 240 }}
      anchorItem={{ type: 'row', key: '120', alignment: 0 }}
    />,
  )

  await waitFor(() => {
    const view = targetLabel.current
    if (view === null || view.parent === undefined) throw new Error('target row not mounted after anchor')
    expect(view.text).toBe('Row 120 rev 1')
  })
})
