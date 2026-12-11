import { Linking } from 'nitro-links'
import { Button, Column, defineWidget, Link, Row, Text, Toggle, Widgets, type WidgetActionEvent } from 'nitro-ui-widgets'

interface Todo { id: string; title: string; done: boolean }
interface TodoData { items: Todo[] }
declare function readTodos(): TodoData
declare function updateTodo(id: string, done: boolean): TodoData
declare function appendQuickTask(): TodoData

export const todos = defineWidget({
  kind: 'todos',
  displayName: 'Todos',
  description: 'Check off tasks from your Home Screen.',
  families: ['medium', 'large'],
  placeholder: { items: [{ id: '1', title: 'Ship widgets', done: false }] },
  timeline() {
    const saved = readTodos()
    return { entries: [{ date: new Date(), data: saved }], refresh: 'never' }
  },
  actions: {
    toggleItem({ payload, value }) {
      if (typeof payload !== 'string') return
      const next = updateTodo(payload, value === true)
      Widgets.setData('todos', next)
    },
    addQuickTask() {
      const next = appendQuickTask()
      Widgets.setData('todos', next)
    },
  },
  render(data) {
    return (
      <Column alignment="start" spacing={6} fillWidth fillHeight>
        {data.items.map((item) => (
          <Toggle key={item.id} action="toggleItem" payload={item.id} isOn={item.done} style="checkbox">
            <Text variant="footnote">{item.title}</Text>
          </Toggle>
        ))}
        <Button action="addQuickTask" padding={8} background="#4F46E5" cornerRadius={8}>
          <Text variant="caption" weight="semibold" color="#FFFFFF">Add task</Text>
        </Button>
      </Column>
    )
  },
})

export const linkRow = (
  <Row spacing={8} fillWidth>
    <Link url="/widgets/link/alpha" padding={8} background="#312E81" cornerRadius={8} fillWidth>
      <Text variant="footnote" color="#EEF2FF">Open Alpha</Text>
    </Link>
    <Link url="/widgets/link/beta" padding={8} background="#312E81" cornerRadius={8} fillWidth>
      <Text variant="footnote" color="#EEF2FF">Open Beta</Text>
    </Link>
  </Row>
)

export function listeners() {
  const stopLinks = Linking.addURLListener((url) => {
    console.log('Opened from widget:', url)
  })
  const stop = Widgets.addActionListener((event: WidgetActionEvent) => {
    console.log(`[${event.kind}] ${event.name}`, event.payload, event.value)
  })
  return [stopLinks, stop]
}
