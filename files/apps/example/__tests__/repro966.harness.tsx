import { createRef } from 'react'
import { ScrollView, ScrollViewContent, Text, type ViewRef } from 'nitro-ui-renderer'
import { describe, expect, it, render } from 'nitro-ui-harness'

const LONG = 'a'.repeat(100_000)
const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
type Framed = { getFrame(): { height: number } }

describe('repro 966', () => {
  it('two 100,000 character Text views in a ScrollView', async () => {
    for (let run = 1; run <= 5; run++) {
      const ref = createRef<ViewRef>()
      const start = performance.now()
      await render(
        <ScrollView>
          <ScrollViewContent ref={ref as never} layout={{ width: 300 }}>
            <Text>{LONG}</Text>
            <Text>{LONG}</Text>
          </ScrollViewContent>
        </ScrollView>,
      )
      const commit = performance.now()
      await nextFrame()
      await nextFrame()
      const drawn = performance.now()
      const height = (ref.current as unknown as Framed).getFrame().height
      console.log(`run ${run}: commit ${(commit - start).toFixed(0)} ms, first drawn frame ${(drawn - start).toFixed(0)} ms, content height ${height.toFixed(0)}`)
      expect(height).toBeGreaterThan(10_000)
      await render(null)
      await nextFrame()
      await nextFrame()
    }
  }, 900_000)
})
