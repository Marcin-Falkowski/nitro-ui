import { useCallback, useContext, useImperativeHandle, useLayoutEffect, useRef } from 'react'
import { RootLayoutContext } from '../../contexts/RootLayoutContext'
import type { TextInput as NativeTextInput } from '../../specs/TextInput/TextInput.nitro'
import type { TextInputEdit } from '../../specs/TextInput/TextInputEdit'
import type { TextInputEditResult } from '../../specs/TextInput/TextInputEditResult'
import { TextInputHost } from './TextInputHost'
import type { TextInputProps } from './TextInputProps'

/**
 * An editable input with an optional multiline mode.
 * Defaults to a height of 44 points, or 120 for multiline; layout props override it.
 * Unconstrained dimensions use the native content size.
 * Content is clipped by default; multiline inputs scroll within their bounds.
 * The ref exposes {@linkcode NativeTextInput}.
 * @see {@linkcode TextInputProps}
 */
export function TextInput(props: TextInputProps) {
  const {
    defaultValue,
    multiline = false,
    maxLength,
    autoFocus,
    onBeforeTextChange,
    onTextChanged,
    onSelectionChanged,
    onFocus,
    onBlur,
    onSubmitEditing,
    ref,
    layout,
    ...hostProps
  } = props
  const requestLayout = useContext(RootLayoutContext)
  if (requestLayout === undefined) {
    throw new Error('TextInput must be used inside a NitroUI root created by renderRoot().')
  }
  if (maxLength !== undefined && (Number.isInteger(maxLength) === false || maxLength < 0)) {
    throw new Error('TextInput.maxLength must be a nonnegative integer.')
  }
  if (multiline && props.secureTextEntry === true) {
    throw new Error('TextInput.secureTextEntry requires a single-line TextInput.')
  }
  const observesSelection = onSelectionChanged !== undefined
  const decidesEdits = onBeforeTextChange !== undefined || maxLength !== undefined
  const inputRef = useRef<NativeTextInput | null>(null)
  const initialText = useRef(defaultValue ?? '')
  const initialMultiline = useRef(multiline)
  const initialAutoFocus = useRef(autoFocus === true)
  const committedProps = useRef(props)

  if (multiline !== initialMultiline.current) {
    throw new Error('Changing TextInput.multiline requires a new React key.')
  }

  const attachInput = useCallback((input: NativeTextInput | null) => {
    inputRef.current = input
    if (input === null) {
      return
    }
    const subscriptions = [
      input.addOnLayoutInvalidatedListener(requestLayout),
      input.addOnTextChangedListener((change) => {
        committedProps.current.onTextChanged?.(change)
      }),
      input.addOnFocusChangedListener((focused) => {
        const current = committedProps.current
        if (focused) current.onFocus?.()
        else current.onBlur?.()
      }),
      input.addOnSubmitEditingListener((change) => {
        committedProps.current.onSubmitEditing?.(change)
      }),
    ]
    return () => {
      for (const subscription of subscriptions) subscription.remove()
      inputRef.current = null
    }
  }, [requestLayout])

  useLayoutEffect(() => {
    committedProps.current = props
  })

  // One stable native callback reads the committed props, so a new inline function does not cross to native each render.
  useLayoutEffect(() => {
    const input = inputRef.current
    if (input === null || decidesEdits === false) {
      return
    }
    input.setOnBeforeTextChange((edit) => {
      const current = committedProps.current
      return decideEdit(limitEdit(edit, current.maxLength), current.onBeforeTextChange)
    })
    return () => input.setOnBeforeTextChange(undefined)
  }, [decidesEdits])

  useLayoutEffect(() => {
    if (observesSelection === false) {
      return
    }
    const input = inputRef.current
    if (input === null) {
      return
    }
    const subscription = input.addOnSelectionChangedListener((change) => {
      committedProps.current.onSelectionChanged?.(change)
    })
    return subscription.remove
  }, [observesSelection])

  useLayoutEffect(() => {
    if (initialAutoFocus.current) {
      inputRef.current?.focus()
    }
  }, [])

  useImperativeHandle(ref, () => {
    const input = inputRef.current
    if (input === null) {
      throw new Error('TextInput native view is not mounted.')
    }
    return input
  }, [])

  return (
    <TextInputHost
      {...hostProps}
      ref={attachInput}
      multiline={multiline}
      initialText={initialText.current}
      layout={{ height: multiline ? 120 : 44, overflow: 'hidden', ...layout }}
    />
  )
}

function decideEdit(
  edit: TextInputEdit,
  decide: ((edit: TextInputEdit) => string | TextInputEditResult) | undefined,
): TextInputEditResult {
  if (decide === undefined) {
    return { text: edit.proposedText }
  }
  const result = decide(edit)
  return typeof result === 'string' ? { text: result } : result
}

/** Cuts the inserted text so the result fits maxLength, without splitting a surrogate pair. */
function limitEdit(edit: TextInputEdit, maxLength: number | undefined): TextInputEdit {
  if (maxLength === undefined || edit.proposedText.length <= maxLength) {
    return edit
  }
  const kept = edit.text.length - (edit.range.end - edit.range.start)
  let room = Math.max(0, maxLength - kept)
  const code = edit.insertedText.charCodeAt(room - 1)
  if (room > 0 && code >= 0xd800 && code <= 0xdbff) {
    room -= 1
  }
  const insertedText = edit.insertedText.slice(0, room)
  const proposedText = edit.text.slice(0, edit.range.start) + insertedText + edit.text.slice(edit.range.end)
  return { ...edit, insertedText, proposedText }
}
