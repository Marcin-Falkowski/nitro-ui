import { Application } from '../../hybrids'
import { registerView } from '../../ViewRegistry'
import { viewPropsSetters } from '../../ViewPropSetters'
import { processColor } from '../../ColorValue'
import type { SharedViewProps } from '../View'
import type { TextInputProps } from './TextInputProps'

type ForwardedProps = Pick<TextInputProps,
  'placeholder' | 'color' | 'placeholderColor' | 'selectionColor' | 'fontSize' | 'fontWeight' | 'font' | 'textAlign' |
  'inputMode' | 'autoCapitalize' | 'autoCorrect' | 'spellCheck' | 'secureTextEntry' | 'autoComplete' |
  'enterKeyHint' | 'submitBehavior' | 'readOnly' | 'selectTextOnFocus' | 'caretHidden' | 'maxLength'
>

/** Construction and view props for the internal TextInput host. */
export type TextInputHostProps = Omit<SharedViewProps, 'children'> & ForwardedProps & {
  /** The backing view choice, applied at construction. */
  multiline: boolean
  /** The initial text, applied at construction. */
  initialText: string
}

/** Internal host for the React TextInput component. */
export const TextInputHost = registerView('TextInput', (props: TextInputHostProps) => {
  const input = Application.createTextInput(props.multiline)
  input.setText(props.initialText)
  return input
}, {
  ...viewPropsSetters,
  placeholder(input, value) { input.placeholder = value },
  color(input, value) { input.color = value === undefined ? undefined : processColor(value) },
  placeholderColor(input, value) { input.placeholderColor = value === undefined ? undefined : processColor(value) },
  selectionColor(input, value) { input.selectionColor = value === undefined ? undefined : processColor(value) },
  fontSize(input, value) { input.fontSize = value },
  fontWeight(input, value) { input.fontWeight = value },
  font(input, value) { input.font = value },
  textAlign(input, value) { input.textAlign = value },
  inputMode(input, value) { input.inputMode = value },
  autoCapitalize(input, value) { input.autoCapitalize = value },
  autoCorrect(input, value) { input.autoCorrect = value },
  spellCheck(input, value) { input.spellCheck = value },
  secureTextEntry(input, value) { input.secureTextEntry = value },
  autoComplete(input, value) { input.autoComplete = value },
  enterKeyHint(input, value) { input.enterKeyHint = value },
  submitBehavior(input, value) { input.submitBehavior = value },
  readOnly(input, value) { input.readOnly = value },
  selectTextOnFocus(input, value) { input.selectTextOnFocus = value },
  caretHidden(input, value) { input.caretHidden = value },
  maxLength(input, value) { input.maxLength = value },
})
