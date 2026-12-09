import { Text } from 'nitro-ui-widgets'

function Status({ title }: { title: string }) {
  return <Text>{title}</Text>
}

export default function render(title: string) {
  return <Status title={title} />
}
