import { Column, DateText, defineWidget, LiveActivities, Text, Widgets } from 'nitro-ui-widgets'

export const readmeWidget = defineWidget<{ title: string; start: Date }>({
  kind: 'next-event',
  displayName: { en: 'Next event', de: 'Nächstes Ereignis' },
  description: 'Shows your next event.',
  families: ['small', 'medium'],
  backgroundGradient: { colors: ['#0F172A', '#1E1B4B'], direction: 'diagonal' },
  contentMarginsDisabled: false,
  containerBackgroundRemovable: true,
  push: true,
  placeholder: { title: 'Event', start: new Date() },
  async timeline() {
    const start = new Date(Date.now() + 15 * 60_000)
    return {
      entries: [{ date: new Date(), url: '/events/standup', relevance: { score: 85, duration: 900 }, data: { title: 'Standup', start: start } }],
      refresh: start,
    }
  },
  render(event) {
    return (
      <Column alignment="start" spacing={4} fillWidth fillHeight>
        <Text variant="headline">{event.title}</Text>
        <DateText date={event.start} format="relative" color="secondary" />
      </Column>
    )
  },
})

export async function readme(start: Date) {
  Widgets.setData('next-event', { title: 'Standup', start: start.getTime() })
  Widgets.setParameterOptions('scores', 'team', [{ value: 'bos', title: 'Boston' }])
  Widgets.setEntityOptions('scores', 'workspace', [
    { id: 'ws-1', title: 'Core Team', subtitle: 'Pro · 12 members', image: 'bolt.shield.fill', fields: { tier: 'pro' } },
  ])
  const id = LiveActivities.start('focus', { task: 'Deep work' }, { step: 1, totalSteps: 5 }, { push: true })
  await LiveActivities.update(id, { step: 2, totalSteps: 5 }, { alert: { title: 'Step 2' } })
  await LiveActivities.end(id, { dismissal: 'immediate' })
}
