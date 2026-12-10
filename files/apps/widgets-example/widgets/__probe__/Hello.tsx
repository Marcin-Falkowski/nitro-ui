import { Text } from 'nitro-ui-renderer'

export function Hello() {
  const value = 'hello'.toUpperCase()
  return <Text>{value}</Text>
}
