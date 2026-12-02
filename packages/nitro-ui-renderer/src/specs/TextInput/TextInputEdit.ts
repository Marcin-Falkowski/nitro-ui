import type { TextInput } from './TextInput.nitro'
import type { TextRange } from '../TextRange'

/**
 * What caused an edit, named after the HTML `InputEvent.inputType` values.
 * Edits without a known source report `insertText`, or `deleteContentBackward` when nothing is inserted.
 */
export type EditInputType =
  | 'insertText'
  | 'insertLineBreak'
  | 'insertFromPaste'
  | 'insertCompositionText'
  | 'insertReplacementText'
  | 'deleteContentBackward'
  | 'deleteContentForward'
  | 'deleteByCut'

/** A proposed edit passed to {@linkcode TextInput.setOnBeforeTextChange}. */
export interface TextInputEdit {
  /** The text before the edit, or before composition began. */
  text: string
  /** The full text that would result from accepting the edit. */
  proposedText: string
  /** The UTF-16 range of text that the edit replaces. */
  range: TextRange
  /** The text inserted at range. Empty for deletions. */
  insertedText: string
  /** What caused the edit: typing, a line break, paste, committed composition, a replacement such as autofill, a delete key or cut. */
  inputType: EditInputType
  /** The selection before the edit. Undefined after composition or when there was no selection. */
  selection?: TextRange
}
