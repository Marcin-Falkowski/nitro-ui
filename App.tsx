import { useLayoutEffect, useMemo, useState } from 'react'
import { GestureRecognizerState, LongPressGestureRecognizer, View } from 'nitro-ui-renderer'
import { createStackNavigator, NavigationContainer, useNavigation, usePreventRemove, type StackNavigationProp } from 'nitro-ui-navigation'
import { Text } from './Text'

type Routes = { Home: undefined; Editor: undefined }
const Stack = createStackNavigator<Routes>()

function Button({ text, onTap }: { text: string; onTap: () => void }) {
  const press = useMemo(() => {
    const g = new LongPressGestureRecognizer()
    g.minimumPressDuration = 0
    g.onLongPress = ({ state }) => { if (state === GestureRecognizerState.Ended) onTap() }
    return g
  }, [onTap])
  return (
    <Text gestureRecognizers={[press]} layout={{ padding: 12, margin: 10 }} style={{ background: '#88ccff' }} color="black">{text}</Text>
  )
}

function Home() {
  const navigation = useNavigation<StackNavigationProp<Routes>>()
  return (
    <View layout={{ flex: 1, padding: 20 }} style={{ background: '#ccffcc' }}>
      <Text color="black">Home ready</Text>
      <Button text="Open editor" onTap={() => navigation.push('Editor')} />
    </View>
  )
}

function Editor() {
  const navigation = useNavigation<StackNavigationProp<Routes>>()
  const [prevent, setPrevent] = useState(true)
  const [attempts, setAttempts] = useState(0)
  const [routes, setRoutes] = useState(-1)
  usePreventRemove(prevent, () => {
    setAttempts((n) => n + 1)
    setRoutes(navigation.getState().routes.length)
  })
  const status = attempts === 0 ? 'No attempts yet' : attempts === 1 && routes === 2 ? 'Blocked once' : 'Unexpected state'
  return (
    <View layout={{ flex: 1, padding: 20 }} style={{ background: '#ffddaa' }}>
      <Text color="black">Editor ready</Text>
      <Text color="black">{status}</Text>
      <Text color="black">{`attempts=${attempts} routes=${routes}`}</Text>
      <Text color="black">{prevent ? 'Preventing' : 'Allowed'}</Text>
      <Button text="Allow leaving" onTap={() => setPrevent(false)} />
    </View>
  )
}

export function App({ onReady }: { onReady: () => void }) {
  useLayoutEffect(onReady, [onReady])
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Home">
        <Stack.Screen name="Home" component={Home} options={{ title: 'Navigate up' }} />
        <Stack.Screen name="Editor" component={Editor} options={{ title: 'Editor' }} />
      </Stack.Navigator>
    </NavigationContainer>
  )
}
