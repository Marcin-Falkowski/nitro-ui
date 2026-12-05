import { createRef } from 'react'
import { expect, it, render, waitFor } from 'nitro-ui-harness'
import { Text, View, type ViewDefinitionMap, type ViewRef } from 'nitro-ui-renderer'

type TextRef = ViewDefinitionMap['Text']['view']

function nextFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()))
}

it('applies changed text padding before unchanged frame writes', async () => {
  const label = createRef<TextRef>()
  const rendered = await render(<Text ref={label} layout={{ width: 120, height: 20, paddingHorizontal: 2 }}>hello</Text>)
  await nextFrame()
  const view = label.current
  if (view == null) throw new Error('missing text view')
  const before = view.getFrame()
  expect(before.width).toBe(120)
  expect(before.height).toBe(20)

  await rendered.rerender(<Text ref={label} layout={{ width: 120, height: 20, paddingHorizontal: 12 }}>hello</Text>)
  const same = view.getFrame()
  view.setFrame(same)

  await waitFor(() => {
    const after = view.getFrame()
    expect(after.width).toBe(120)
    expect(after.height).toBe(20)
  })
})

it('preserves child-driven native host sizing on unchanged child frames', async () => {
  const outer = createRef<ViewRef>()
  const inner = createRef<ViewRef>()

  await render(
    <View ref={outer} layout={{}}>
      <View ref={inner} layout={{ width: 80, height: 18 }} />
    </View>,
  )
  await nextFrame()

  const outerView = outer.current
  const innerView = inner.current
  if (outerView == null || innerView == null) throw new Error('missing views')

  await waitFor(() => {
    const frame = outerView.getFrame()
    expect(frame.width).toBe(80)
    expect(frame.height).toBe(18)
  })

  const childFrame = innerView.getFrame()
  innerView.setFrame(childFrame)

  await waitFor(() => {
    const frame = outerView.getFrame()
    expect(frame.width).toBe(80)
    expect(frame.height).toBe(18)
  })
})
