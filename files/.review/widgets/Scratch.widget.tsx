import { defineWidget, Text } from 'nitro-ui-widgets'

export default defineWidget({
  kind: 'scratch-all',
  displayName: { en: 'Scratch "all"', de: 'Kratzer' },
  description: 'Every parameter type.',
  families: ['small', 'accessoryRectangular'],
  background: '#112233',
  parameters: [
    { name: 'label', title: 'Label', type: 'string', default: 'Say "hi"\n' },
    { name: 'note', title: 'Note', type: 'string' },
    { name: 'offset', title: 'Offset', type: 'number', default: -5 },
    { name: 'ratio', title: 'Ratio', type: 'number', default: 0.5 },
    { name: 'count', title: 'Count', type: 'number' },
    { name: 'showOdds', title: { de: 'Quoten', en: 'Show odds' }, type: 'boolean', default: false },
    { name: 'flag', title: 'Flag', type: 'boolean' },
    { name: 'league', title: 'League', type: 'enum', default: 'nfl', options: [{ value: 'nba', title: 'NBA' }, { value: 'nfl', title: { en: 'NFL', de: 'NFL' } }] },
    { name: 'size', title: 'Size', type: 'enum', options: [{ value: 'a b', title: 'A B' }] },
    { name: 'team', title: 'Team', type: 'dynamic' },
    { name: 'default', title: 'Keyword', type: 'string', default: 'x' },
  ],
  placeholder: null,
  timeline() {
    return { entries: [], refresh: 'never' as const }
  },
  render() {
    return <Text>x</Text>
  },
})
