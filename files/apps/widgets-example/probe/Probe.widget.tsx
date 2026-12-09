import { Column, Text } from 'nitro-ui-widgets'

export function ProbeCard({ title }: { title: string }) {
  return (
    <Column>
      <Text>{title}</Text>
    </Column>
  )
}
