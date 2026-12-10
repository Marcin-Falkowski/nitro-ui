import Week from './Week.widget'
import Ticker from './Ticker.activity'

function Label(props: { items: number[] }) {
  return null
}

export function App({ n }: { n: number }) {
  const items = [n, n + 1]
  return <Label items={items} />
}

;(globalThis as any).__prWidgetOut = [App, Week, Ticker]
