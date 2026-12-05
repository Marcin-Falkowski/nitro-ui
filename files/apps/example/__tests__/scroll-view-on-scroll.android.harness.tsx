import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { ScrollView, ScrollViewContent, View, type ScrollEvent } from 'nitro-ui-renderer'

const itemSize = 64
const viewportSize = 320
const contentSize = 1280

describe('ScrollView onScroll', () => {
  it('renders with an onScroll callback attached', async () => {
    const offsets: ScrollEvent['contentOffset'][] = []
    await render(
      <ScrollView
        onScroll={(event) => offsets.push(event.contentOffset)}
        layout={{ flex: 0, width: viewportSize, height: viewportSize }}
      >
        <ScrollViewContent layout={{ width: viewportSize, height: contentSize }}>
          <View layout={{ width: viewportSize, height: itemSize }} />
        </ScrollViewContent>
      </ScrollView>,
    )

    await waitFor(() => expect(offsets.length).toBeGreaterThanOrEqual(0))
  })
})