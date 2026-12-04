import { useState } from 'react'
import { ScrollView, ScrollViewContent, TapGestureRecognizer, Text, View } from 'nitro-ui-renderer'

// Repro for #1133: on iOS, content offset inside the ScrollView (padding on the
// ScrollView, or margin on the ScrollViewContent) is not counted in contentSize,
// so the "END" row below can't be scrolled into view.
type Mode = 'padding' | 'margin'

const rows = Array.from({ length: 20 }, (_, i) => i + 1)

export function ScrollOffsetScreen() {
  const [mode, setMode] = useState<Mode>('padding')
  const toggle = [Object.assign(new TapGestureRecognizer(), {
    onTap: () => setMode(m => (m === 'padding' ? 'margin' : 'padding')),
  })]
  return (
    <View layout={{ flex: 1 }}>
      <View layout={{ padding: 12 }} gestureRecognizers={toggle}>
        <Text color="white">Mode: {mode} (tap to switch). Scroll to the very end: END must be fully visible.</Text>
      </View>
      <ScrollView
        layout={mode === 'padding' ? { padding: 40 } : undefined}
        style={{ background: '#222' }}
      >
        <ScrollViewContent layout={mode === 'margin' ? { margin: 40 } : undefined}>
          {rows.map(i => (
            <View key={i} layout={{ height: 40, justifyContent: 'center' }} style={{ background: i % 2 ? '#354168' : '#4a5a8a' }}>
              <Text color="white">Row {i}</Text>
            </View>
          ))}
          <View layout={{ height: 40, justifyContent: 'center' }} style={{ background: '#e5484d' }}>
            <Text color="white">END</Text>
          </View>
        </ScrollViewContent>
      </ScrollView>
    </View>
  )
}
