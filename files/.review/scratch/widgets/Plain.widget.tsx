import { defineWidget, Text } from 'nitro-ui-widgets'

export default defineWidget({
  kind: 'plain',
  displayName: 'Plain',
  description: { en: 'Plain widget', fr: 'Widget simple' },
  families: ['small'],
  placeholder: 1,
  timeline() {
    return { entries: [], refresh: 'never' }
  },
  render() {
    return <Text>hi</Text>
  },
})
