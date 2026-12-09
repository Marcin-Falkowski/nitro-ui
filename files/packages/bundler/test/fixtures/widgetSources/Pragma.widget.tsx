/** @jsxImportSource nitro-ui-widgets */
import { Text } from 'nitro-ui-widgets'

function Label({ title }: { title: string }) {
  return <Text>{title}</Text>
}

export default function render(title: string) {
  return <Label title={title} />
}
