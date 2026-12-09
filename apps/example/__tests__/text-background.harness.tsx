import type { ComponentProps, RefAttributes } from 'react'
import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { AnimationCurve, Text, type SharedStyleProps } from 'nitro-ui-renderer'

// On iOS a Text keeps its background on the label's layer, where cornerRadius rounds it and view.animate()
// animates it, instead of in UILabel's backgroundColor, which UILabel draws into the text bitmap. Rounding and
// animation are visual, so these tests check the part a script can see: a Text's background reads back as it was
// set, through every change, on both platforms.

/** The native view a Text ref receives. */
type TextRef = ComponentProps<typeof Text> extends RefAttributes<infer View> ? View : never

const blue = 0x2454bfff
const translucentBlue = 0x2454bf66
const red = 0xff3b30ff

function textWith(style: SharedStyleProps, onRef: (view: TextRef | null) => void) {
  return (
    <Text ref={onRef} layout={{ height: 40 }} style={style}>
      Text
    </Text>
  )
}

/** Renders a Text and resolves with its native view and a function that renders it again with another style. */
async function renderText(style: SharedStyleProps) {
  const mounted: { view?: TextRef } = {}
  const onRef = (instance: TextRef | null) => {
    if (instance !== null) mounted.view = instance
  }
  const result = await render(textWith(style, onRef))
  const view = mounted.view
  if (view === undefined) throw new Error('The Text did not mount.')
  return {
    view: view,
    restyle: (next: SharedStyleProps) => result.rerender(textWith(next, onRef)),
  }
}

describe('Text background', () => {
  it('reads back an opaque background', async () => {
    const { view } = await renderText({ background: blue })
    expect(view.backgroundColor).toBe(blue)
  })

  it('reads back a translucent background', async () => {
    const { view } = await renderText({ background: translucentBlue })
    expect(view.backgroundColor).toBe(translucentBlue)
  })

  it('has no background when none is set', async () => {
    const { view } = await renderText({})
    expect(view.backgroundColor).toBeUndefined()
  })

  it('reads back a rounded background', async () => {
    const { view } = await renderText({ background: blue, cornerRadius: 12 })
    expect(view.backgroundColor).toBe(blue)
    expect(view.cornerRadius).toBe(12)
  })

  it('follows a change of background', async () => {
    const { view, restyle } = await renderText({ background: blue })
    await restyle({ background: red })
    expect(view.backgroundColor).toBe(red)
  })

  it('clears a background that is removed', async () => {
    const { view, restyle } = await renderText({ background: blue })
    await restyle({})
    expect(view.backgroundColor).toBeUndefined()
  })

  it('clears a background set to undefined directly', async () => {
    const { view } = await renderText({ background: blue })
    view.setBackgroundColor(undefined)
    expect(view.backgroundColor).toBeUndefined()
  })

  it('rejects a color that is not a 32-bit integer', async () => {
    const { view } = await renderText({ background: blue })
    expect(() => view.setBackgroundColor(0.5)).toThrow()
    expect(view.backgroundColor).toBe(blue)
  })

  it('ends an animation at the new background', async () => {
    const { view } = await renderText({ background: blue, cornerRadius: 12 })
    view.animate(0.2, AnimationCurve.Linear, () => view.setBackgroundColor(red)).startAnimation()
    await waitFor(() => expect(view.backgroundColor).toBe(red), { timeout: 2000 })
  })

  it('reads back the background of a single-line core-text Text', async () => {
    const mounted: { view?: TextRef } = {}
    await render(
      <Text ref={(instance) => { if (instance !== null) mounted.view = instance }} iosRenderer="core-text" numberOfLines={1} style={{ background: blue }}>
        Text
      </Text>,
    )
    expect(mounted.view?.backgroundColor).toBe(blue)
  })
})
