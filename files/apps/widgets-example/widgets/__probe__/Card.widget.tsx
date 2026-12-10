import { Column, defineWidget, Text } from 'nitro-ui-widgets'
import { Badge } from './Badge'

export default defineWidget({
  kind: 'probe',
  displayName: 'Probe',
  families: ['small'],
  placeholder: { n: 1 },
  timeline() {
    return { entries: [{ date: new Date(), data: { n: 2 } }] }
  },
  render(data: { n: number }) {
    return (
      <Column>
        <Text>{String(data.n)}</Text>
        <Badge label="x" />
      </Column>
    )
  },
} as never)
