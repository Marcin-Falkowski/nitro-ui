import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  List,
  ListDataSource,
  TapGestureRecognizer,
  View,
  useSafeAreaInsets,
  type ListItem,
  type ListRef,
  type ListRenderers,
  type ScrollEvent,
} from 'nitro-ui-renderer'
import { Text } from './Text'

type RowTypes = { row: { n: number } }

const bandColors = ['#e5484d', '#f76b15', '#ffc53d', '#46a758', '#0090ff', '#8e4ec6', '#00a2a2', '#8b5a2b', '#555555', '#2a7d2a']

const items: readonly ListItem<RowTypes>[] = Array.from({ length: 200 }, (_, index) => ({
  key: `${index + 1}`,
  type: 'row',
  data: { n: index + 1 },
}))

function rowLabel(n: number) {
  if (n === 1) return 'FIRST row 1'
  if (n === 150) return 'TARGET row 150'
  return `Row ${n}`
}

const renderers: ListRenderers<RowTypes> = {
  row: ({ item }) => {
    const n = item.data.n
    const background = n === 150 ? '#ff00ff' : bandColors[Math.floor((n - 1) / 20) % bandColors.length]
    return (
      <View layout={{ height: 70, paddingHorizontal: 16, justifyContent: 'center', marginBottom: 2 }} style={{ background }}>
        <Text color="white" fontSize={22}>{rowLabel(n)}</Text>
      </View>
    )
  },
}

function Button({ title, onPress }: { title: string; onPress: () => void }) {
  const gestures = useMemo(() => {
    const gesture = new TapGestureRecognizer()
    gesture.onTap = onPress
    return [gesture]
  }, [onPress])
  return (
    <Text
      layout={{ padding: 12, marginRight: 8 }}
      style={{ background: 'rgba(120, 120, 128, 0.24)', cornerRadius: 6 }}
      gestureRecognizers={gestures}
    >
      {title}
    </Text>
  )
}

export function App({ onReady }: { onReady: () => void }) {
  useLayoutEffect(onReady, [onReady])
  const insets = useSafeAreaInsets()
  const listRef = useRef<ListRef<RowTypes>>(null)
  const [dataSource] = useState(() => {
    const source = new ListDataSource<RowTypes>()
    source.replaceData(items)
    return source
  })
  const eventsRef = useRef(0)
  const [status, setStatus] = useState({ events: 0, offset: 0, command: 'none' })

  const onScroll = useCallback((event: ScrollEvent) => {
    eventsRef.current += 1
    const events = eventsRef.current
    const offset = Math.round(event.contentOffset.y)
    setStatus(previous => ({ ...previous, events, offset }))
  }, [])

  const animateTo150 = useCallback(() => {
    eventsRef.current = 0
    setStatus(previous => ({ ...previous, events: 0, command: 'animated to 150' }))
    listRef.current?.scrollToItem({ type: 'row', key: '150', alignment: 0.5, animated: true })
  }, [])

  const jumpTo1 = useCallback(() => {
    eventsRef.current = 0
    setStatus(previous => ({ ...previous, events: 0, command: 'jump to 1' }))
    listRef.current?.scrollToItem({ type: 'row', key: '1', animated: false })
  }, [])

  return (
    <View layout={{ flex: 1, paddingTop: insets.top, paddingBottom: insets.bottom }} style={{ background: '#ffffff' }}>
      <View layout={{ padding: 12 }}>
        <Text color="black">Scroll test ready</Text>
        <View layout={{ flexDirection: 'row', marginTop: 8 }}>
          <Button title="Animate to row 150" onPress={animateTo150} />
          <Button title="Jump to row 1" onPress={jumpTo1} />
        </View>
        <Text color="black" fontSize={14} layout={{ marginTop: 8 }}>
          {`Last: ${status.command}, scroll events: ${status.events}, offset: ${status.offset}`}
        </Text>
      </View>
      <List
        ref={listRef}
        dataSource={dataSource}
        renderers={renderers}
        onScroll={onScroll}
        layout={{ flex: 1 }}
      />
    </View>
  )
}
