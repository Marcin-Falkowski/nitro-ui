import { defineWidget, Text } from 'nitro-ui-widgets'

export default defineWidget({
  kind: 'scratch-all',
  displayName: { de: 'Probe', en: 'Scratch' },
  description: 'Every parameter type',
  families: ['small'],
  parameters: [
    { name: 'label', title: 'Label', type: 'string', default: 'Say "hi" \\ there' },
    { name: 'note', title: 'Note', type: 'string' },
    { name: 'count', title: 'Count', type: 'number', default: -2.5 },
    { name: 'limit', title: 'Limit', type: 'number' },
    { name: 'enabled', title: 'Enabled', type: 'boolean', default: true },
    { name: 'flag', title: 'Flag', type: 'boolean' },
    { name: 'mode', title: { de: 'Modus', en: 'Mode' }, type: 'enum', options: [{ value: 'a', title: 'A' }, { value: 'b-c', title: { de: 'Be', en: 'B' } }] },
    { name: 'size', title: 'Size', type: 'enum', default: 'large', options: [{ value: 'small', title: 'Small' }, { value: 'large', title: 'Large' }] },
    { name: 'team', title: 'Team', type: 'dynamic' },
    { name: 'default', title: 'Keyword name', type: 'string', default: 'x' },
  ],
  placeholder: 0,
  timeline() {
    return { entries: [{ date: new Date(), data: 0 }], refresh: 'never' }
  },
  render() {
    return <Text>x</Text>
  },
})
