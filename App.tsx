import { useCallback, useLayoutEffect, useMemo, useState, useSyncExternalStore } from 'react'
import {
  createListDataSource,
  List,
  TapGestureRecognizer,
  View,
  useSafeAreaInsets,
  type ListItem,
  type ListRenderers,
  type ViewRef,
} from 'nitro-ui-renderer'
import { Text } from './Text'

const rowHeight = 60
const lineHeight = 20
const itemCount = 60
const viewportHeight = 480

const extraLines = new Map<number, number>()
const listeners = new Set<() => void>()
function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
function grow(changes: Record<number, number>) {
  for (const [index, lines] of Object.entries(changes)) {
    extraLines.set(Number(index), (extraLines.get(Number(index)) ?? 0) + lines)
  }
  for (const listener of listeners) listener()
}
const expectedHeight = (index: number) => rowHeight + (extraLines.get(index) ?? 0) * lineHeight

const views = new Map<number, ViewRef>()
let viewport: ViewRef | undefined

const rowColors = [0xe5484dff, 0x46a758ff, 0x0090ffff, 0xffc53dff, 0x8e4ec6ff, 0xf76b15ff]

function Row({ index }: { index: number }) {
  const lines = useSyncExternalStore(subscribe, () => extraLines.get(index) ?? 0)
  return (
    <View
      ref={(view: ViewRef | null) => {
        if (view === null) return
        views.set(index, view)
        return () => {
          if (views.get(index) === view) views.delete(index)
        }
      }}
      layout={{ height: rowHeight + lines * lineHeight, justifyContent: 'center', paddingHorizontal: 12 }}
      style={{ background: rowColors[index % rowColors.length] }}
    >
      <Text color="white">{`row ${index} (${rowHeight + lines * lineHeight} pt)`}</Text>
    </View>
  )
}

type RowTypes = { row: { index: number } }
const items: readonly ListItem<RowTypes>[] = Array.from({ length: itemCount }, (_, index) => ({
  key: `${index}`,
  type: 'row',
  data: { index: index },
}))
const renderers: ListRenderers<RowTypes> = {
  row: ({ item }) => <Row index={item.data.index} />,
}

function misplacedRows(): { checked: number; problems: string[] } {
  if (viewport === undefined) return { checked: 0, problems: ['list not mounted'] }
  const bounds = viewport.getFrameInWindow()
  const rows = [...views.entries()]
    .map(([index, view]) => ({ index: index, frame: view.getFrameInWindow() }))
    .filter(({ frame }) => frame.height > 0 && frame.y >= bounds.y - 0.5 && frame.y + frame.height <= bounds.y + bounds.height + 0.5)
    .sort((a, b) => a.index - b.index)
  if (rows.length < 3) return { checked: rows.length, problems: [`only ${rows.length} rows on screen`] }
  const problems: string[] = []
  rows.forEach(({ index, frame }, position) => {
    if (Math.abs(frame.height - expectedHeight(index)) > 0.5) {
      problems.push(`row ${index} is ${Math.round(frame.height)} tall, not ${expectedHeight(index)}`)
    }
    const previous = rows[position - 1]
    if (previous !== undefined && previous.index === index - 1) {
      const previousBottom = previous.frame.y + previous.frame.height
      if (Math.abs(frame.y - previousBottom) > 0.5) {
        problems.push(`row ${index} starts at ${Math.round(frame.y)}, not ${Math.round(previousBottom)}`)
      }
    }
  })
  return { checked: rows.length, problems: problems }
}

function Button({ title, onPress }: { title: string; onPress: () => void }) {
  const gestures = useMemo(() => {
    const gesture = new TapGestureRecognizer()
    gesture.onTap = onPress
    return [gesture]
  }, [onPress])
  return (
    <Text
      layout={{ padding: 10, marginRight: 8 }}
      style={{ background: 'rgba(120, 120, 128, 0.2)', cornerRadius: 6 }}
      gestureRecognizers={gestures}
    >
      {title}
    </Text>
  )
}

export function App({ onReady }: { onReady: () => void }) {
  useLayoutEffect(onReady, [onReady])
  const insets = useSafeAreaInsets()
  const dataSource = useMemo(() => {
    const source = createListDataSource<RowTypes>()
    source.replaceData(items)
    return source
  }, [])
  const [result, setResult] = useState('Not checked')
  const [detail, setDetail] = useState('')
  const growRow = useCallback(() => grow({ 3: 4 }), [])
  const check = useCallback(() => {
    const { checked, problems } = misplacedRows()
    setResult(problems.length === 0 ? 'Rows in place' : 'Rows misplaced')
    setDetail(`${checked} rows checked. ${problems.slice(0, 3).join('; ')}`)
  }, [])

  return (
    <View layout={{ flex: 1, paddingTop: insets.top + 8, paddingHorizontal: 8 }}>
      <View layout={{ flexDirection: 'row', marginBottom: 8 }}>
        <Button title="Grow row 3" onPress={growRow} />
        <Button title="Check rows" onPress={check} />
      </View>
      <Text>{result}</Text>
      <Text layout={{ marginBottom: 8 }}>{detail}</Text>
      <View
        ref={(view: ViewRef | null) => {
          if (view !== null) viewport = view
        }}
        layout={{ height: viewportHeight }}
      >
        <List dataSource={dataSource} renderers={renderers} estimatedItemSize={rowHeight} />
      </View>
    </View>
  )
}
