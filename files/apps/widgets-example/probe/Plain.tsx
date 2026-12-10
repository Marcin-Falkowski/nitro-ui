import { Text } from 'nitro-ui-renderer'

export function PlainView(props: { label: string }) {
  return <Text>{props.label}</Text>
}
