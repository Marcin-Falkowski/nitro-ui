import { createContext } from 'react'
import type { View } from '../specs/View.nitro'
import type { ViewController } from '../specs/ViewController.nitro'

/**
 * The part of a view controller that NitroUI hooks read.
 * A real `ViewController` satisfies it, and so can a test fake.
 */
export type RootViewController = Pick<
  ViewController,
  'keyboardInset' | 'addOnSafeAreaInsetsChangedListener' | 'addOnKeyboardInsetChangedListener'
> & {
  readonly view: Pick<View, 'safeAreaInsets'>
}

/** The view controller hosting the current React rendering root. */
export const RootContext = createContext<RootViewController | undefined>(undefined)
