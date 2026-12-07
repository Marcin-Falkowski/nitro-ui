import { useContext, useMemo } from 'react'
import { RendererContext } from '../contexts/RendererContext'
import { KeyboardLayoutBinding, keyboardFollower, type KeyboardGeometry } from '../KeyboardLayoutBinding'
import type { LayoutStyleProps } from '../types/LayoutStyleProps'
import { useRootContext } from './useRootContext'

export type { KeyboardGeometry }

/**
 * Layout that follows the keyboard along a path the caller decides.
 *
 * `layout` maps the keyboard's height to the layout props of a view that depend on it. Spread the result into the
 * view's `layout`, next to the props that do not: `<View layout={{ flex: 1, ...keyboard }} />`. The keyboard's props
 * take precedence over the ones next to them.
 *
 * iOS calls `layout` for every keyframe of a keyboard transition before the transition starts, and animates the view
 * through the frames that result. Android calls it on every frame. Either way no component renders while the keyboard
 * moves, so `layout` must only depend on its argument and on values from the last render.
 */
export function useKeyboardLayout(layout: (keyboard: KeyboardGeometry) => LayoutStyleProps): LayoutStyleProps {
  const controller = useRootContext()
  const renderer = useContext(RendererContext)
  if (renderer === undefined) {
    throw new Error('useKeyboardLayout must be used inside a NitroUI root created by renderRoot().')
  }
  // A new function makes new props, so the views get it even where the props around them are memoized.
  return useMemo(() => {
    const follower = keyboardFollower(controller, renderer.flushLayout)
    return new KeyboardLayoutBinding(follower, layout).props()
  }, [controller, renderer, layout])
}
