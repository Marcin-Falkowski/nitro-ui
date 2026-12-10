import { defineWidget, Text } from 'nitro-ui-widgets'

export default defineWidget({
  kind: 'scratch-two',
  displayName: 'Two',
  description: 'Only a dynamic parameter',
  families: ['medium'],
  parameters: [{ name: 'team', title: 'Team', type: 'dynamic' }],
  placeholder: {},
  timeline() {
    return { entries: [], refresh: 'never' }
  },
  render() {
    return <Text>x</Text>
  },
})
