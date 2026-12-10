import { defineWidget, Text } from 'nitro-ui-widgets'

export default defineWidget({
  kind: 'scratch.all',
  displayName: { de: 'Alles', 'en-US': 'Everything' },
  description: 'Every "parameter" type\nwith quotes',
  families: ['small', 'accessoryRectangular'],
  background: '#112233',
  parameters: [
    { name: 'label', title: 'Label', type: 'string', default: 'Hi "there"' },
    { name: 'note', title: 'Note', type: 'string' },
    { name: 'offset', title: 'Offset', type: 'number', default: -1.5 },
    { name: 'count', title: 'Count', type: 'number' },
    { name: 'compact', title: 'Compact', type: 'boolean', default: true },
    { name: 'flag', title: 'Flag', type: 'boolean' },
    { name: 'mode', title: { fr: 'Mode' }, type: 'enum', options: [{ value: 'a', title: 'A' }, { value: 'b-c', title: { de: 'Be', en: 'B' } }] },
    { name: 'team', title: 'Team', type: 'dynamic' },
    { name: 'default', title: 'Keyword', type: 'string', default: 'x' },
    { name: 'repeat', title: 'Keyword two', type: 'boolean' },
  ],
  placeholder: {},
  timeline() {
    return { entries: [], refresh: 'never' }
  },
  render() {
    return <Text>x</Text>
  },
})
