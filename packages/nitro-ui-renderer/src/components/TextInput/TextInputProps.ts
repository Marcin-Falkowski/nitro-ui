import type { RefAttributes } from 'react'
import type { ColorValue } from '../../ColorValue'
import type { FontAsset } from '../../types/FontAsset'
import type { TextInput } from '../../specs/TextInput/TextInput.nitro'
import type { TextInputChange } from '../../specs/TextInput/TextInputChange'
import type { TextInputEdit } from '../../specs/TextInput/TextInputEdit'
import type { TextInputEditResult } from '../../specs/TextInput/TextInputEditResult'
import type { SharedViewProps } from '../View'

/** Props for the TextInput component. The ref exposes the native {@linkcode TextInput}. */
export type TextInputProps = Omit<SharedViewProps, 'children'> & RefAttributes<TextInput> &
  Partial<Pick<TextInput,
    'fontSize' | 'fontWeight' | 'textAlign' |
    'inputMode' | 'autoCapitalize' | 'autoCorrect' | 'spellCheck' | 'secureTextEntry' |
    'autoComplete' | 'enterKeyHint' | 'submitBehavior' | 'readOnly' | 'selectTextOnFocus' | 'caretHidden'
  >> & {
  /** Accepts newlines and scrolls vertically. Cannot change without a new React key. @default false */
  multiline?: boolean
  /** The text displayed while empty. */
  placeholder?: string
  /** Text color. Defaults to black on Android and the system label color on iOS, which follows dark mode. */
  color?: ColorValue
  /** Placeholder color. Defaults to the platform placeholder color. */
  placeholderColor?: ColorValue
  /** Highlight, caret and selection-handle color. Defaults to the platform accent. */
  selectionColor?: ColorValue
  /** Font face imported from a .ttf or .otf file. Omit to use the system font. */
  font?: FontAsset
  /**
   * The most UTF-16 code units user edits may produce. Insertions are cut to fit before
   * onBeforeTextChange sees them, and a surrogate pair is never split. Programmatic setText is not limited.
   */
  maxLength?: number
  /** Focuses the input once it is mounted. Later changes are ignored. @default false */
  autoFocus?: boolean
  /** Reports native text or marked-text changes, including provisional keyboard input. */
  onTextChanged?: (change: TextInputChange) => void
  /** Reports native selection or marked-text changes, including changes without a text edit. */
  onSelectionChanged?: (change: TextInputChange) => void
  /** Called when the input gains focus. */
  onFocus?: () => void
  /** Called when the input loses focus. */
  onBlur?: () => void
  /** Called when the enter key submits; see submitBehavior. */
  onSubmitEditing?: (change: TextInputChange) => void
  /** The initial text. Later changes are ignored. @default '' */
  defaultValue?: string
  /**
   * Decides a user edit synchronously. Return proposedText to accept, text to reject, or another string
   * to transform; return `{ text, selection }` to also place the caret, otherwise it follows the edit.
   * Provisional composition is left untouched; the completed text is evaluated on confirmation.
   * Programmatic setText calls bypass this callback. Do not mutate the input inside it.
   */
  onBeforeTextChange?: (edit: TextInputEdit) => string | TextInputEditResult
}
