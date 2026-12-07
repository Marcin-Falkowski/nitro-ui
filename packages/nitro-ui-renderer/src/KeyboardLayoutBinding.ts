import type { ListenerSubscription } from './specs/ListenerSubscription'
import type { ViewController } from './specs/ViewController.nitro'
import type { LayoutStyleProps } from './types/LayoutStyleProps'

export interface KeyboardGeometry {
  /** How far the docked keyboard reaches above the bottom edge of the screen's root view, in points. */
  height: number
  /** The height the keyboard is moving to. Equal to `height` while the keyboard rests. */
  targetHeight: number
}

/**
 * The key under which layout props carry a {@linkcode KeyboardLayoutBinding}. Object spread copies symbol keys, so the
 * binding stays with the props it is spread into, and `for...in` skips them, so diffing layout props ignores it.
 */
export const keyboardLayoutKey = Symbol('useKeyboardLayout')

type BoundLayoutStyleProps = LayoutStyleProps & { [keyboardLayoutKey]?: KeyboardLayoutBinding }

/** The layout function of one render of `useKeyboardLayout`, and the keyboard it follows. */
export class KeyboardLayoutBinding {
  constructor(
    readonly follower: KeyboardFollower,
    /** Returns the props that depend on the keyboard. They go on top of the rest of the view's layout. */
    readonly layout: (keyboard: KeyboardGeometry) => LayoutStyleProps,
  ) {}

  /** Layout props that carry this binding and nothing else. */
  props(): LayoutStyleProps {
    const props: BoundLayoutStyleProps = { [keyboardLayoutKey]: this }
    return props
  }
}

export function keyboardLayoutBindingOf(layout: LayoutStyleProps): KeyboardLayoutBinding | undefined {
  if (!(keyboardLayoutKey in layout)) return undefined
  const binding = layout[keyboardLayoutKey]
  return binding instanceof KeyboardLayoutBinding ? binding : undefined
}

/** A view whose layout follows the keyboard. */
export interface KeyboardBoundView {
  /** Lays the view out for `keyboard`. Returns whether its layout props changed. */
  update(keyboard: KeyboardGeometry): boolean
}

/** Follows the keyboard of one view controller while views are bound to it, with one layout pass per change. */
export class KeyboardFollower {
  private readonly views = new Set<KeyboardBoundView>()
  private following: { subscription: ListenerSubscription; keyboard: KeyboardGeometry } | undefined

  constructor(
    private readonly controller: ViewController,
    private readonly flushLayout: () => void,
  ) {}

  /** Where the keyboard is now. */
  get keyboard(): KeyboardGeometry {
    if (this.following !== undefined) return this.following.keyboard
    const height = this.controller.keyboardHeight
    return { height: height, targetHeight: height }
  }

  add(view: KeyboardBoundView): void {
    this.views.add(view)
    if (this.following !== undefined) return
    const subscription = this.controller.addOnKeyboardHeightChangedListener(this.onKeyboardChanged)
    const height = this.controller.keyboardHeight
    this.following = { subscription: subscription, keyboard: { height: height, targetHeight: height } }
  }

  remove(view: KeyboardBoundView): void {
    this.views.delete(view)
    if (this.views.size > 0 || this.following === undefined) return
    this.following.subscription.remove()
    this.following = undefined
  }

  private readonly onKeyboardChanged = (height: number, targetHeight: number): void => {
    if (this.following === undefined) return
    const keyboard: KeyboardGeometry = { height: height, targetHeight: targetHeight }
    this.following.keyboard = keyboard
    let changed = false
    for (const view of this.views) {
      if (view.update(keyboard)) changed = true
    }
    // On iOS the frames of this pass belong to the keyframe that is being laid out.
    if (changed) this.flushLayout()
  }
}

const followers = new WeakMap<ViewController, KeyboardFollower>()

/** The follower of `controller`'s keyboard, shared by every view bound to it. */
export function keyboardFollower(controller: ViewController, flushLayout: () => void): KeyboardFollower {
  const existing = followers.get(controller)
  if (existing !== undefined) return existing
  const follower = new KeyboardFollower(controller, flushLayout)
  followers.set(controller, follower)
  return follower
}
