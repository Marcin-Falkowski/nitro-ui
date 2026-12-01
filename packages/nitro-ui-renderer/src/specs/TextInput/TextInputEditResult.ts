import type { TextInput } from './TextInput.nitro'
import type { TextRange } from '../TextRange'

/** The decision returned from {@linkcode TextInput.setOnBeforeTextChange}. */
export interface TextInputEditResult {
  /** The accepted text: the edit's proposedText accepts, its text rejects, and another string transforms. */
  text: string
  /** The selection after the edit, clamped to the accepted text. Undefined lets the caret follow the edit. */
  selection?: TextRange
}
