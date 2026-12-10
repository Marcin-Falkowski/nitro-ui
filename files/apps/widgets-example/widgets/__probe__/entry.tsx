import { registerApp, Text } from 'nitro-ui-renderer'
import card from './Card.widget'
import { Hello } from './Hello'

function App() {
  return (
    <Text>
      {String((card as { kind?: string }).kind)}
      <Hello />
    </Text>
  )
}

registerApp(App)
