import { defineWidget, Text } from 'nitro-ui-widgets'

export default defineWidget({
  kind: 'scores-live',
  displayName: { en: 'Scores', 'de-DE': 'Spielstände' },
  description: 'Live "scores" \\ for a team.',
  families: ['small', 'medium'],
  background: '#000000',
  parameters: [
    { name: 'team', title: 'Team', type: 'dynamic' },
    { name: 'league', title: 'League', type: 'enum', default: 'nba', options: [{ value: 'nba', title: 'NBA' }, { value: 'nfl', title: { de: 'Football', en: 'NFL' } }] },
    { name: 'division', title: 'Division', type: 'enum', options: [{ value: 'east', title: 'East' }] },
    { name: 'showOdds', title: 'Show odds', type: 'boolean', default: false },
    { name: 'flag', title: 'Flag', type: 'boolean' },
    { name: 'label', title: 'Label', type: 'string', default: 'Hi "there"' },
    { name: 'note', title: 'Note', type: 'string' },
    { name: 'offset', title: 'Offset', type: 'number', default: -1.5 },
    { name: 'count', title: 'Count', type: 'number' },
  ],
  placeholder: 0,
  timeline() {
    return { entries: [], refresh: 'atEnd' }
  },
  render() {
    return <Text>x</Text>
  },
})
