import type { TextInput } from './TextInput.nitro'
import type { TextRange } from '../TextRange'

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
  /** The selection before the edit. Undefined after composition or when there was no selection. */
  selection?: TextRange
}
