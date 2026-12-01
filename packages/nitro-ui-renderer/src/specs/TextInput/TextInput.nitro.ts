import { Android, iOS } from 'nitro-core'
import type { Application } from '../Application.nitro'
import type { ListenerSubscription } from '../ListenerSubscription'
import type { View } from '../View.nitro'
import type { TextInputChange } from './TextInputChange'
import type { TextInputEdit } from './TextInputEdit'
import type { TextRange } from '../TextRange'
import type { FontWeight, TextAlignment } from '../Label.nitro'
import type { TextInputEditResult } from './TextInputEditResult'
import type { AutoCapitalize, AutoComplete, EnterKeyHint, InputMode, SubmitBehavior } from './TextInputTraits'

export * from '#nitro/TextInput'

/** An editable view created by {@linkcode Application.createTextInput}. */
@Android({ language: 'kotlin', allowMultipleImplementations: true })
@iOS({ language: 'swift', allowMultipleImplementations: true })
export declare class TextInput extends View {
  /** Whether this input accepts multiple lines. Fixed at construction. */
  readonly multiline: boolean
  /** The current text, including provisional keyboard input. */
  readonly text: string
  /** The selected text or caret position. Undefined when there is no selection. */
  readonly selectedTextRange?: TextRange
  /** Provisional keyboard text awaiting confirmation. Undefined when no composition is active. */
  readonly markedTextRange?: TextRange
  /** The text displayed while empty. Defaults to undefined. */
  placeholder?: string
  /** Whether this input is the first responder. */
  readonly isFocused: boolean

  /** Text color as 0xRRGGBBAA. Undefined uses opaque black. */
  color?: number
  /** Placeholder color as 0xRRGGBBAA. Undefined uses the platform placeholder color. */
  placeholderColor?: number
  /** Positive text size, in points on iOS and scaled pixels on Android. Undefined uses 17. */
  fontSize?: number
  /** System font weight. Non-regular weights require Android 9+. Undefined uses regular. */
  fontWeight?: FontWeight
  /** Resource identifier from an imported .ttf or .otf file. Undefined selects the system font. */
  font?: string
  /** Horizontal text alignment relative to the layout direction. Undefined uses start. */
  textAlign?: TextAlignment
  /** Highlight, caret and selection-handle tint as 0xRRGGBBAA. Undefined uses the platform accent. */
  selectionColor?: number

  /** The virtual keyboard to show, using the HTML inputmode values. Undefined uses text. */
  inputMode?: InputMode
  /** Automatic capitalization. Undefined keeps the platform default. */
  autoCapitalize?: AutoCapitalize
  /** Automatic correction while typing. Undefined keeps the platform default. */
  autoCorrect?: boolean
  /** Spelling checks and suggestions. Undefined keeps the platform default. */
  spellCheck?: boolean
  /** Obscures the text and disables suggestions. Single-line inputs only. Undefined means false. */
  secureTextEntry?: boolean
  /** An HTML autocomplete token used for autofill. iOS 16 ignores the cc-exp, cc-csc and bday tokens. Undefined keeps the platform default. */
  autoComplete?: AutoComplete
  /** The label of the keyboard's enter key, using the HTML enterkeyhint values. Undefined uses the platform default. */
  enterKeyHint?: EnterKeyHint
  /**
   * What the enter key does. Single-line inputs treat newline as submit.
   * Undefined: single-line inputs report submit and keep the platform's enter handling; multiline inputs insert a newline.
   */
  submitBehavior?: SubmitBehavior
  /** Rejects user edits while keeping the text focusable and selectable. Programmatic setText still applies. */
  readOnly?: boolean
  /** Selects all text when the input gains focus. Undefined means false. */
  selectTextOnFocus?: boolean
  /** Hides the caret. Undefined means false. */
  caretHidden?: boolean
  /**
   * The most UTF-16 code units user edits may produce. Insertions are cut to fit before the edit
   * decision callback sees them, and a surrogate pair is never split. Programmatic setText is not limited.
   * Undefined means no limit.
   */
  maxLength?: number

  /**
   * Replaces the text without emitting a native edit event. Equal values are ignored.
   * Applies selection when given, otherwise preserves the selection within the new text's bounds.
   * Defers replacement until keyboard composition finishes.
   */
  setText(text: string, selection?: TextRange): void
  /**
   * Selects the UTF-16 range from start to end, clamped to the text. Equal offsets place the caret.
   * Ignored while keyboard composition is active.
   */
  setSelection(start: number, end: number): void
  /**
   * Replaces the edit decision callback. Undefined removes it and accepts native edits.
   * Return proposedText to accept, text to reject, or another string to transform.
   * A returned selection is applied after the edit; otherwise the caret follows the edit.
   * Composition is evaluated when confirmed, leaving provisional text untouched.
   * Programmatic setText calls bypass this callback. Keep it synchronous and do not mutate the input inside it.
   * A thrown error rejects the edit and is reported through the UI error handler.
   */
  setOnBeforeTextChange(callback: ((edit: TextInputEdit) => TextInputEditResult) | undefined): void
  /** Requests focus. Returns false when the input cannot become first responder. */
  focus(): boolean
  /** Ends editing. Returns whether the input is no longer first responder. */
  blur(): boolean
  /** Observes native text or marked-text changes. Remove the subscription when observation ends. */
  addOnTextChangedListener(listener: (change: TextInputChange) => void): ListenerSubscription
  /** Observes native selection or marked-text changes, including changes without a text edit. */
  addOnSelectionChangedListener(listener: (change: TextInputChange) => void): ListenerSubscription
  /** Observes focus changes. Remove the subscription when observation ends. */
  addOnFocusChangedListener(listener: (focused: boolean) => void): ListenerSubscription
  /** Observes the enter key when submitBehavior is not newline. Remove the subscription when observation ends. */
  addOnSubmitEditingListener(listener: (change: TextInputChange) => void): ListenerSubscription
  /**
   * Requests a renderer layout pass when text or placeholder measurement changes.
   * Includes programmatic updates. Remove the subscription when observation ends.
   * @internal
   */
  addOnLayoutInvalidatedListener(listener: () => void): ListenerSubscription
}
