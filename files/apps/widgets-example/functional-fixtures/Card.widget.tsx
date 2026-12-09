import { Text } from 'nitro-ui-widgets'

function Card({ title }: { title: string }) {
  return <Text>{title}</Text>
}

export default function render(title: string) {
  return <Card title={title} />
}
