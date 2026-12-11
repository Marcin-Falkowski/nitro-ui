import { Button, Column, DateText, defineLiveActivity, Icon, LiveActivities, ProgressBar, Row, Spacer, Text } from 'nitro-ui-widgets'
import { z } from 'zod'

const attributesSchema = z.object({ task: z.string() })
const stateSchema = z.object({
  start: z.number(),
  end: z.number(),
  step: z.number(),
  totalSteps: z.number(),
  paused: z.boolean(),
})

export const focus = defineLiveActivity({
  kind: 'example-focus',
  parse: ({ attributes, state }) => ({
    attributes: attributesSchema.parse(attributes),
    state: stateSchema.parse(state),
  }),
  actions: {
    toggleFocusNote({ payload }) {
      console.log('Focus note action:', payload)
    },
  },
  render(attrs, state, context) {
    const end = new Date(state.end)
    if (context.family === 'small') {
      return {
        lockScreen: (
          <Row alignment="center" spacing={6} padding={8}>
            <Text variant="caption" weight="bold">{attrs.task}</Text>
            <Spacer />
            <Text variant="caption" monospaced>{state.step}/{state.totalSteps}</Text>
          </Row>
        ),
        compact: { leading: <Icon image={{ sfSymbol: 'timer' }} />, trailing: <Text>{state.step}</Text> },
        minimal: <Icon image={{ sfSymbol: 'timer' }} />,
        expanded: { center: <Text>{attrs.task}</Text> },
      }
    }

    return {
      url: '/widgets/activity',
      background: '#0F172A',
      keylineTint: '#38BDF8',
      systemActionForegroundColor: '#38BDF8',
      lockScreen: (
        <Column alignment="start" spacing={8} padding={14} fillWidth>
          <Row alignment="center" fillWidth>
            <Text variant="headline" color="#F8FAFC">{attrs.task}</Text>
            <Spacer />
            <DateText date={end} format="timer" color="#38BDF8" />
          </Row>
          <Row alignment="center" spacing={8} fillWidth>
            <Text variant="caption" color="#CBD5E1">
              Step {state.step} of {state.totalSteps}
            </Text>
            <Spacer />
            <Button action="toggleFocusNote" payload={{ step: state.step }} padding={6} background="#1E293B" cornerRadius={8}>
              <Text variant="caption" weight="semibold" color="#38BDF8">Log</Text>
            </Button>
          </Row>
          <ProgressBar value={state.step} total={state.totalSteps} color="#38BDF8" />
        </Column>
      ),
      compact: {
        leading: <Icon image={{ sfSymbol: 'bolt.fill' }} size={13} color="#38BDF8" />,
        trailing: <DateText date={end} format="timer" width={42} color="#38BDF8" />,
      },
      minimal: <Icon image={{ sfSymbol: 'bolt.fill' }} size={13} color="#38BDF8" />,
      expanded: {
        leading: <Icon image={{ sfSymbol: 'bolt.fill' }} size={18} color="#38BDF8" />,
        center: <Text variant="headline" color="#F8FAFC">{attrs.task}</Text>,
        trailing: <Text variant="caption" color="#94A3B8">{state.step}/{state.totalSteps}</Text>,
        bottom: <ProgressBar value={state.step} total={state.totalSteps} color="#38BDF8" />,
      },
    }
  },
})

export async function lifecycle() {
  if (LiveActivities.enabled) {
    const id = LiveActivities.start(
      'example-focus',
      { task: 'Deep work' },
      { start: Date.now(), end: Date.now() + 25 * 60_000, step: 1, totalSteps: 5, paused: false },
      { push: true, relevanceScore: 80 },
    )
    await LiveActivities.update(
      id,
      { start: Date.now(), end: Date.now() + 20 * 60_000, step: 2, totalSteps: 5, paused: false },
      { alert: { title: 'Step 2', body: 'Halfway through setup' } },
    )
    await LiveActivities.end(id, {
      state: { start: Date.now(), end: Date.now(), step: 5, totalSteps: 5, paused: false },
      dismissal: 'immediate',
    })
  }
  const list = LiveActivities.list()
  const stopToken = LiveActivities.addPushTokenListener((id, token) => { void id; void token })
  const stopStart = LiveActivities.addPushToStartTokenListener((token) => { void token })
  const stopStatus = LiveActivities.addStatusListener((id, status) => {
    console.log(`Activity ${id} is now ${status}`)
  })
  return [list, stopToken, stopStart, stopStatus]
}
