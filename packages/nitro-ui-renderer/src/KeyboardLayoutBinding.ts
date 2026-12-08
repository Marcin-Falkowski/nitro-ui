import type { ColorValue } from './ColorValue'
import type { SharedStyleProps } from './components/View'
import type { ListenerSubscription } from './specs/ListenerSubscription'
import type { ViewController } from './specs/ViewController.nitro'
import type { LayoutStyleProps } from './types/LayoutStyleProps'

export interface KeyboardGeometry {
  /** How far the docked keyboard reaches above the bottom edge of the screen's root view, in points. */
  height: number
  /** The height the keyboard is moving to. Equal to `height` while the keyboard rests. */
  targetHeight: number
}

const keyboardStyleKeys = [
  'opacity',
  'translateX',
  'translateY',
  'translateZ',
  'scale',
  'scaleX',
  'scaleY',
  'scaleZ',
  'rotate',
  'cornerRadius',
  'borderColor',
  'background',
] as const

/**
 * Style props that can follow the keyboard. iOS animates each of them through the values of a transition's keyframes.
 * A gradient background and `boxShadow` are left out: iOS could only show their value at the end of a transition.
 */
export type KeyboardStyleProps = Pick<SharedStyleProps<ColorValue>, (typeof keyboardStyleKeys)[number]>

/** What the function of `useKeyboardLayout` returns: layout props and the style props that can follow the keyboard. */
export type KeyboardLayoutProps = LayoutStyleProps & KeyboardStyleProps

/**
 * The key under which `layout` and `style` props carry a {@linkcode KeyboardLayoutBinding}. Object spread copies symbol
 * keys, so the binding stays with the props it is spread into, and `for...in` skips them, so diffing props ignores it.
 */
export const keyboardLayoutKey = Symbol('useKeyboardLayout')

type BoundProps = KeyboardLayoutProps & { [keyboardLayoutKey]?: KeyboardLayoutBinding }

/** The function of one render of `useKeyboardLayout`, and the keyboard it follows. */
export class KeyboardLayoutBinding {
  private lastKeyboard: KeyboardGeometry | undefined
  private lastResult: KeyboardLayoutProps = {}

  constructor(
    readonly follower: KeyboardFollower,
    /** Returns the props that depend on the keyboard. They go on top of the rest of the view's `layout` and `style`. */
    readonly layout: (keyboard: KeyboardGeometry) => KeyboardLayoutProps,
  ) {}

  /** Props that carry this binding and nothing else. */
  props(): KeyboardLayoutProps {
    const props: BoundProps = { [keyboardLayoutKey]: this }
    return props
  }

  /**
   * The function's result for `keyboard`. The follower passes one object per keyboard change, so the views bound to
   * this binding share one call per change, through `layout` and `style` alike.
   */
  result(keyboard: KeyboardGeometry): KeyboardLayoutProps {
    if (keyboard !== this.lastKeyboard) {
      this.lastResult = this.layout(keyboard)
      this.lastKeyboard = keyboard
    }
    return this.lastResult
  }

  /** The props of the last call. */
  get lastProps(): KeyboardLayoutProps {
    return this.lastResult
  }
}

export function keyboardLayoutBindingOf(props: object): KeyboardLayoutBinding | undefined {
  if (!(keyboardLayoutKey in props)) return undefined
  const binding = props[keyboardLayoutKey]
  return binding instanceof KeyboardLayoutBinding ? binding : undefined
}

/** A view whose `layout` or `style` follows the keyboard. */
export interface KeyboardBoundView {
  readonly binding: KeyboardLayoutBinding
  /** The prop that carries the binding. */
  readonly prop: 'layout' | 'style'
  /** Applies the binding's result for `keyboard`. Returns whether the view's layout props changed. */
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
    // About once per transition: the keyboard is at its target at the last keyframe or frame.
    if (__DEV__ && height === targetHeight) warnAboutUntakenProps(this.views)
  }
}

const warnings = new Set<string>()
const styleKeys: ReadonlySet<string> = new Set(keyboardStyleKeys)

/** Warns once about returned props that no view takes, usually because the result is not spread into one prop. */
function warnAboutUntakenProps(views: ReadonlySet<KeyboardBoundView>): void {
  const bindings = new Map<KeyboardLayoutBinding, { layout: boolean; style: boolean }>()
  for (const view of views) {
    const taken = bindings.get(view.binding) ?? { layout: false, style: false }
    taken[view.prop] = true
    bindings.set(view.binding, taken)
  }
  for (const [binding, taken] of bindings) {
    const untaken: { layout: string[]; style: string[] } = { layout: [], style: [] }
    for (const key in binding.lastProps) {
      const prop = styleKeys.has(key) ? 'style' : 'layout'
      if (!taken[prop]) untaken[prop].push(key)
    }
    for (const prop of ['layout', 'style'] as const) {
      const keys = untaken[prop].join(', ')
      const warning = `${prop}: ${keys}`
      if (keys === '' || warnings.has(warning)) continue
      warnings.add(warning)
      console.warn(
        `[useKeyboardLayout] The function returns ${keys}, but no view takes the result in its ${prop}, so the ` +
        `keyboard moves nothing with ${untaken[prop].length === 1 ? 'it' : 'them'}. Spread the result into the ` +
        `view's ${prop} as well: ${prop}={{ ...keyboard }}.`,
      )
    }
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
