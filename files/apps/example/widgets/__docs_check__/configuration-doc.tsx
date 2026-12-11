import { Column, defineWidget, Text, Widgets, type WidgetEntityOption } from 'nitro-ui-widgets'

export const sprint = defineWidget({
  kind: 'sprint-status',
  displayName: { en: 'Sprint status', de: 'Sprint-Status' },
  description: 'Tracks your active sprint.',
  families: ['small', 'medium', 'large'],
  parameters: [
    { name: 'heading', title: 'Heading', type: 'string', default: 'Sprint' },
    { name: 'goal', title: 'Goal', type: 'number', default: 10 },
    { name: 'compact', title: 'Compact mode', type: 'boolean', default: false },
    { name: 'launchDate', title: 'Launch date', type: 'date', default: '2026-01-01T00:00:00.000Z' },
    { name: 'docsUrl', title: 'Docs URL', type: 'url', default: 'https://nitro.margelo.com' },
    {
      name: 'theme',
      title: 'Theme',
      type: 'enum',
      default: 'indigo',
      options: [
        { value: 'indigo', title: 'Indigo' },
        { value: 'emerald', title: 'Emerald' },
      ],
    },
    {
      name: 'tags',
      title: 'Tags',
      type: 'enumArray',
      default: ['ios'],
      options: [
        { value: 'ios', title: 'iOS' },
        { value: 'android', title: 'Android' },
      ],
    },
    { name: 'project', title: 'Project', type: 'dynamic' },
    { name: 'workspace', title: 'Workspace', type: 'entity' },
    { name: 'assignee', title: 'Assignee', type: 'contact' },
    { name: 'office', title: 'Office', type: 'location' },
    { name: 'brief', title: 'Brief', type: 'file' },
  ] as const,
  recommendations: [
    {
      description: { en: 'Emerald Sprint Goal', de: 'Smaragd-Sprintziel' },
      configuration: { heading: 'Sprint', theme: 'emerald', goal: 25, tags: ['ios', 'android'] },
    },
  ],
  placeholder: { updatedAt: 'Now' },
  timeline() {
    return { entries: [{ date: new Date(), data: { updatedAt: 'Live' } }], refresh: 'never' }
  },
  render(_data, context) {
    const config = context.configuration
    const launch: Date = config.launchDate
    const goal: number = config.goal
    void launch
    void goal
    return (
      <Column alignment="start" spacing={4} fillWidth fillHeight>
        <Text variant="headline">{config.heading}</Text>
        <Text variant="caption" color="secondary">
          {config.workspace?.title ?? 'No workspace'} · {config.tags.join(', ')}
        </Text>
        <Text variant="caption" color="secondary">
          {config.assignee?.displayName ?? 'Unassigned'} · {config.office?.locality ?? 'Remote'}
        </Text>
      </Column>
    )
  },
})

export function options() {
  Widgets.setParameterOptions('sprint-status', 'project', [
    { value: 'nitro-ui', title: 'NitroUI Core' },
    { value: 'widgets', title: 'Widgets SDK' },
  ])
  Widgets.setEntityOptions('sprint-status', 'workspace', [
    {
      id: 'ws-core',
      title: 'Nitro Core Team',
      subtitle: 'Pro Plan · 12 members',
      image: 'bolt.shield.fill',
      fields: { tier: 'pro', members: 12, active: true },
    },
    {
      id: 'ws-mobile',
      title: 'Mobile Widgets',
      subtitle: 'Enterprise · 28 members',
      image: 'square.grid.2x2.fill',
      fields: { tier: 'enterprise', members: 28, active: true },
    },
  ])
  Widgets.invalidateRecommendations()
  const e: WidgetEntityOption = { id: 'x', title: 'y' }
  return e
}
