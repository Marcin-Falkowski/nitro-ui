import { useEffect, useLayoutEffect, useState } from 'react'
import {
  ScrollView,
  ScrollViewContent,
  TextInput,
  View,
  useKeyboardInset,
  useSafeAreaInsets,
} from 'nitro-ui-renderer'
import { Text } from './Text'

export function App({ onReady }: { onReady: () => void }) {
  useLayoutEffect(onReady, [onReady])
  const insets = useSafeAreaInsets()
  const keyboardInset = useKeyboardInset()
  const [opened, setOpened] = useState(false)

  useEffect(() => {
    if (keyboardInset > 0) setOpened(true)
  }, [keyboardInset])

  const status = keyboardInset > 0
    ? 'Keyboard open'
    : opened
      ? 'Dismissed after open'
      : 'Keyboard not opened yet'

  return (
    <View layout={{ flex: 1, paddingTop: insets.top, paddingBottom: insets.bottom + keyboardInset }} style={{ background: 0xffffffff }}>
      <View layout={{ padding: 12, gap: 6 }} style={{ background: 0x1e3a8aff }}>
        <Text color="white" fontSize={18}>Drag dismiss probe</Text>
        <Text color="white" fontSize={16}>{status}</Text>
        <Text color="white" fontSize={12}>{`inset=${Math.round(keyboardInset)}`}</Text>
      </View>
      <ScrollView keyboardDismissMode="on-drag" layout={{ flex: 1 }} style={{ background: 0xfde68aff }}>
        <ScrollViewContent layout={{ padding: 16, gap: 8 }}>
          <Text color="black">Short content: drag in the yellow blank area.</Text>
          <TextInput
            defaultValue="test query"
            placeholder="Search"
            layout={{ padding: 10 }}
            style={{ background: 0xf0f0f0ff, cornerRadius: 6 }}
          />
        </ScrollViewContent>
      </ScrollView>
    </View>
  )
}
