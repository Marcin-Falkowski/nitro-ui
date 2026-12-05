import React, { useLayoutEffect, useMemo, useState } from 'react'
import { TapGestureRecognizer, Text, View } from 'nitro-ui-renderer'

export function App({ onReady }: { onReady: () => void }) {
  useLayoutEffect(() => {
    onReady()
  }, [onReady])

  const [padded, setPadded] = useState(false)

  const toggle = useMemo(() => {
    const gesture = new TapGestureRecognizer()
    gesture.onTap = () => setPadded(true)
    return gesture
  }, [])

  const text = '12345 67890'

  return (
    <View layout={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <Text layout={{ marginBottom: 12 }}>ready</Text>
      <Text layout={{ marginBottom: 12 }}>Before: 1 line</Text>
      <Text
        gestureRecognizers={[toggle]}
        layout={{ marginBottom: 12, paddingHorizontal: 10, paddingVertical: 10, overflow: 'hidden' }}
        style={{ background: 'rgba(120, 120, 128, 0.16)', cornerRadius: 4 }}
      >
        Increase padding
      </Text>
      <View layout={{ width: 110, height: 48, marginBottom: 12 }} style={{ background: 'rgba(0,0,255,0.08)' }}>
        <Text layout={{ width: 110, height: 48, paddingLeft: padded ? 28 : 0, paddingRight: padded ? 28 : 0 }}>
          {padded ? 'After: 2 lines' : text}
        </Text>
      </View>
    </View>
  )
}
