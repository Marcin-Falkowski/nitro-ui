import { defineWidget, Text } from 'nitro-ui-widgets'

export default defineWidget({
  kind: '7day',
  displayName: 'Edge',
  description: 'Edge',
  families: ['small'],
  parameters: [
    { name: 'default', title: 'Default', type: 'number', default: 3 },
    { name: 'repeat', title: 'Repeat', type: 'enum', default: 'a', options: [{ value: 'a', title: 'A' }, { value: 'b', title: 'B' }] },
    { name: 'perform', title: 'Perform', type: 'boolean', default: true },
  ],
  placeholder: 0,
  timeline() {
    return { entries: [], refresh: 'atEnd' }
  },
  render() {
    return <Text>x</Text>
  },
})
