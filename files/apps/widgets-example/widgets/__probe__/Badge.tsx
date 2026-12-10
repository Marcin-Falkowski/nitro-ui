import { Text } from 'nitro-ui-widgets'

export function Badge(props: { label: string }) {
  const text = props.label.toUpperCase()
  return <Text>{text}</Text>
}
