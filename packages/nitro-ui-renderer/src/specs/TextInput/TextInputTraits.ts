import type { TextInput } from './TextInput.nitro'

/** HTML inputmode values accepted by {@linkcode TextInput.inputMode}. */
export type InputMode = 'none' | 'text' | 'decimal' | 'numeric' | 'tel' | 'search' | 'email' | 'url'
/** Capitalization modes accepted by {@linkcode TextInput.autoCapitalize}. */
export type AutoCapitalize = 'none' | 'sentences' | 'words' | 'characters'
/** HTML enterkeyhint values accepted by {@linkcode TextInput.enterKeyHint}. */
export type EnterKeyHint = 'enter' | 'done' | 'go' | 'next' | 'previous' | 'search' | 'send'
/** Enter key behaviors accepted by {@linkcode TextInput.submitBehavior}. */
export type SubmitBehavior = 'submit' | 'blurAndSubmit' | 'newline'
/** HTML autocomplete tokens accepted by {@linkcode TextInput.autoComplete}. */
export type AutoComplete =
  | 'off'
  | 'name'
  | 'given-name'
  | 'additional-name'
  | 'family-name'
  | 'username'
  | 'email'
  | 'tel'
  | 'current-password'
  | 'new-password'
  | 'one-time-code'
  | 'street-address'
  | 'address-level1'
  | 'address-level2'
  | 'postal-code'
  | 'country-name'
  | 'cc-number'
  | 'cc-exp'
  | 'cc-exp-month'
  | 'cc-exp-year'
  | 'cc-csc'
  | 'bday'
  | 'bday-day'
  | 'bday-month'
  | 'bday-year'
