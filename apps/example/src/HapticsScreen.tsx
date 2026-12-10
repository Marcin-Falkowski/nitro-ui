import { useMemo } from 'react'
import {
  Haptics,
  ScrollView,
  ScrollViewContent,
  TapGestureRecognizer,
  type HapticImpactStyle,
  type HapticNotificationType,
} from 'nitro-ui-renderer'
import { Text } from './Text'

const impactStyles: HapticImpactStyle[] = ['light', 'medium', 'heavy', 'soft', 'rigid']
const notificationTypes: HapticNotificationType[] = ['success', 'warning', 'error']

export function HapticsScreen() {
  return (
    <ScrollView>
      <ScrollViewContent layout={{ padding: 24 }}>
        <Text fontSize={13} color="gray" numberOfLines={1} iosRenderer="core-text">IMPACT</Text>
        {impactStyles.map((style) => (
          <Action key={style} text={`impact('${style}')`} onTap={() => Haptics.impact(style)} />
        ))}
        <Text fontSize={13} color="gray" numberOfLines={1} iosRenderer="core-text" layout={{ marginTop: 28 }}>NOTIFICATION</Text>
        {notificationTypes.map((type) => (
          <Action key={type} text={`notification('${type}')`} onTap={() => Haptics.notification(type)} />
        ))}
        <Text fontSize={13} color="gray" numberOfLines={1} iosRenderer="core-text" layout={{ marginTop: 28 }}>SELECTION</Text>
        <Action text="selection()" onTap={() => Haptics.selection()} />
      </ScrollViewContent>
    </ScrollView>
  )
}

function Action({ text, onTap }: { text: string; onTap: () => void }) {
  const gesture = useMemo(() => {
    const recognizer = new TapGestureRecognizer()
    recognizer.onTap = onTap
    return recognizer
  }, [onTap])

  return (
    <Text fontSize={17} numberOfLines={1} iosRenderer="core-text" layout={{ paddingVertical: 10 }} gestureRecognizers={[gesture]}>
      {text}
    </Text>
  )
}
