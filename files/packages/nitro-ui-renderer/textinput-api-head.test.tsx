import { createRef } from 'react'
import { TextInput, type TextInputRef, type TextInputEdit } from './src'

const ref = createRef<TextInputRef>()

function decision(edit: TextInputEdit) {
  const inserted = edit.insertedText
  const inputType = edit.inputType
  const start = edit.range.start
  const end = edit.selection?.end ?? start
  return {
    text: edit.proposedText + inserted + inputType,
    selection: { start, end },
  }
}

void (
  <TextInput
    ref={ref}
    inputMode="decimal"
    enterKeyHint="next"
    autoCapitalize="none"
    autoCorrect={false}
    spellCheck={false}
    autoComplete="email"
    readOnly
    maxLength={6}
    autoFocus
    secureTextEntry
    submitBehavior="blurAndSubmit"
    selectTextOnFocus
    caretHidden
    selectionColor={0xff0000ff}
    placeholderColor={0x00ff00ff}
    color={0x0000ffff}
    fontSize={16}
    fontWeight="bold"
    textAlign="center"
    onFocus={() => {}}
    onBlur={() => {}}
    onSubmitEditing={(change) => {
      change.selectedTextRange?.start
    }}
    onBeforeTextChange={decision}
  />
)

ref.current?.setText('abc', { start: 1, end: 1 })
ref.current?.setSelection(0, 1)
