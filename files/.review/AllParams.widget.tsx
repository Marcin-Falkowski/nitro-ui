import { defineWidget, Text } from 'nitro-ui-widgets'

export default defineWidget({
  kind: 'all-params',
  displayName: { de: 'Alle', en: 'All' },
  description: 'Every parameter type.',
  families: ['small', 'medium'],
  background: '#112233',
  parameters: [
    { name: 'team', title: 'Team', type: 'dynamic' },
    { name: 'label', title: 'Label', type: 'string' },
    { name: 'greeting', title: { de: 'Gruß', en: 'Greeting "quoted"' }, type: 'string', default: 'Hi "there"\\n' },
    { name: 'offset', title: 'Offset', type: 'number', default: -2.5 },
    { name: 'limit', title: 'Limit', type: 'number' },
    { name: 'showOdds', title: 'Show odds', type: 'boolean', default: false },
    { name: 'flag', title: 'Flag', type: 'boolean' },
    { name: 'league', title: 'League', type: 'enum', options: [{ value: 'nba', title: 'NBA' }, { value: 'nfl-us', title: { de: 'NFL DE', en: 'NFL' } }] },
    { name: 'default', title: 'Keyword name', type: 'number', default: 3 },
  ],
  placeholder: 0,
  timeline() {
    return { entries: [{ date: new Date(), data: 0 }], refresh: 'never' }
  },
  render() {
    return <Text>x</Text>
  },
})
