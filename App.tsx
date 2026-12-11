import { useEffect, useMemo, useRef, useState } from 'react'
import { TapGestureRecognizer, TextInput, View, useKeyboardInset, useSafeAreaInsets, type TextInputRef } from 'nitro-ui-renderer'
import { Text } from './Text'

export function App({ onReady }: { onReady: () => void }) {
  useEffect(() => { onReady() }, [onReady])
  const insets = useSafeAreaInsets()
  const keyboardInset = useKeyboardInset()
  const inputRef = useRef<TextInputRef>(null)
  const [focused, setFocused] = useState(false)
  const [text, setText] = useState('hello')

  useEffect(() => {
    const id = setInterval(() => {
      setFocused(inputRef.current?.isFocused === true)
    }, 150)
    return () => clearInterval(id)
  }, [])

  const focusGesture = useMemo(() => {
    const g = new TapGestureRecognizer()
    g.onTap = () => { inputRef.current?.focus() }
    return [g]
  }, [])

  return (
    <View layout={{ flex: 1, paddingTop: insets.top + 20, paddingHorizontal: 20 }} style={{ background: 0xffffffff }}>
      <Text layout={{ marginBottom: 12 }}>Return test ready</Text>
      <Text
        layout={{ padding: 12, marginBottom: 12 }}
        style={{ background: 0x0090ffff, cornerRadius: 6 }}
        color="white"
        gestureRecognizers={focusGesture}
      >Focus field</Text>
      <TextInput
        ref={inputRef}
        defaultValue="hello"
        placeholder="Single field"
        onTextChanged={(change) => { setText(change.text) }}
        layout={{ padding: 10, marginBottom: 12 }}
        style={{ background: 0xf0f0f0ff, cornerRadius: 6 }}
      />
      <View layout={{ padding: 10, marginBottom: 8 }} style={{ background: focused ? 0xe5484dff : 0x46a758ff, cornerRadius: 6 }}>
        <Text color="white">{focused ? 'State: FOCUSED' : 'State: BLURRED'}</Text>
      </View>
      <Text layout={{ marginBottom: 8 }}>{keyboardInset > 0 ? 'Keyboard: shown' : 'Keyboard: hidden'}</Text>
      <Text>{`Text: ${text}`}</Text>
    </View>
  )
}
