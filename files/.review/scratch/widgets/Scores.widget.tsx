import { defineWidget, Text } from 'nitro-ui-widgets'

export default defineWidget({
  kind: 'live-scores',
  displayName: { de: 'Spielstände', en: 'Scores' },
  description: 'Live scores for a "team".',
  families: ['small', 'medium'],
  parameters: [
    { name: 'team', title: 'Team', type: 'dynamic' },
    { name: 'league', title: { en: 'League', de: 'Liga' }, type: 'enum', default: 'nfl', options: [{ value: 'nba', title: 'NBA' }, { value: 'nfl', title: { de: 'NFL DE', en: 'NFL' } }] },
    { name: 'mode', title: 'Mode', type: 'enum', options: [{ value: 'live', title: 'Live' }, { value: 'final-score', title: 'Final "score"' }] },
    { name: 'showOdds', title: 'Show odds', type: 'boolean', default: false },
    { name: 'limit', title: 'Limit', type: 'number', default: 2.5 },
    { name: 'count', title: 'Count', type: 'number' },
    { name: 'label', title: 'Label', type: 'string', default: 'Hi "there"' },
    { name: 'note', title: 'Note', type: 'string' },
  ],
  placeholder: 1,
  timeline() {
    return { entries: [], refresh: 'never' }
  },
  render() {
    return <Text>hi</Text>
  },
})
