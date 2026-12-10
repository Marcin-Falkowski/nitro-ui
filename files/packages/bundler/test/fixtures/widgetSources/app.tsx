import Week from './Week.widget'

function Label(props: { items: number[] }) {
  return null
}

export function App({ n }: { n: number }) {
  const items = [n, n + 1]
  return <Label items={items} />
}

;(globalThis as any).__prWidgetOut = [App, Week]
