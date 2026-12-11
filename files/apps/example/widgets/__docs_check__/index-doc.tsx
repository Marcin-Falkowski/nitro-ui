import { MMKV } from 'nitro-mmkv'
import { Column, DateText, defineWidget, Text, Widgets } from 'nitro-ui-widgets'

interface EventData {
  title: string
  start: Date
}

export const nextEvent = defineWidget<EventData>({
  kind: 'next-event',
  displayName: { en: 'Next event', de: 'Nächstes Ereignis' },
  description: 'Shows your next upcoming event.',
  families: ['small', 'medium'],
  backgroundGradient: {
    colors: ['#0F172A', '#1E1B4B'],
    direction: 'diagonal',
  },
  placeholder: { title: 'Team standup', start: new Date() },
  async timeline() {
    const start = new Date(Date.now() + 15 * 60_000)
    return {
      entries: [
        {
          date: new Date(),
          url: '/events/standup',
          relevance: { score: 85, duration: 900 },
          data: { title: 'Team standup', start: start },
        },
      ],
      refresh: start,
    }
  },
  render(event) {
    return (
      <Column alignment="start" spacing={4} fillWidth fillHeight>
        <Text variant="headline" color="#F8FAFC">{event.title}</Text>
        <DateText date={event.start} format="relative" color="#94A3B8" />
      </Column>
    )
  },
})

export async function sharing() {
  Widgets.setData('next-event', { title: 'Standup', start: Date.now() + 900_000 })
  const raw = Widgets.getData('next-event')
  Widgets.removeData('next-event')
  Widgets.reloadTimelines('next-event')
  Widgets.reloadAllTimelines()
  const shared = new MMKV({ id: 'widgets', appGroup: Widgets.appGroup })
  const placed = await Widgets.getPlacedWidgets()
  Widgets.invalidateRecommendations()
  const stop = Widgets.addPushTokenListener((event) => {
    console.log('Widget push token:', event.token, event.widgets)
  })
  return [raw, shared, placed, stop]
}
