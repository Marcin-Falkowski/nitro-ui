// Reproducer for margelo/nitro-ui#1135: a stack whose first state already contains a modal
// route should present the sheet on iOS. UIKit drops the presentation when the stack's view
// is not yet in a window, so the modal screen is never shown.
// This is not a fix. Without the fix the iOS test below is expected to fail.
import { useRef } from 'react'
import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { Text, View, useRootContext, type ViewController } from 'nitro-ui-renderer'
import { NavigationContainer, createStackNavigator } from 'nitro-ui-navigation'

type Routes = { Home: undefined; Sheet: undefined }
const Stack = createStackNavigator<Routes>()

function Home() {
  return <View layout={{ flex: 1 }}><Text>Home</Text></View>
}

function makeSheet(controllers: ViewController[]) {
  return function Sheet() {
    const controller = useRootContext()
    const seen = useRef(false)
    if (!seen.current) {
      seen.current = true
      controllers.push(controller)
    }
    return <View layout={{ flex: 1 }}><Text>Sheet</Text></View>
  }
}

async function expectSheetPresented(initialState: Parameters<typeof NavigationContainer>[0]['initialState']) {
  const controllers: ViewController[] = []
  const Sheet = makeSheet(controllers)
  await render(
    <NavigationContainer initialState={initialState}>
      <Stack.Navigator>
        <Stack.Screen name="Home" component={Home} />
        <Stack.Screen name="Sheet" component={Sheet} options={{ presentation: 'modal' }} />
      </Stack.Navigator>
    </NavigationContainer>,
  )
  // A presented sheet sits below the top of its window. A sheet that was dropped is not in a window,
  // so its frame stays relative to its own ancestor and starts at y = 0.
  await waitFor(() => {
    const frame = controllers[0]?.view.getFrameInWindow()
    expect(frame !== undefined && frame.height > 0 && frame.y > 0).toBe(true)
  })
}

describe('initial modal route', () => {
  it('presents the sheet for a deep-linked initial state', async () => {
    await expectSheetPresented({
      index: 1,
      routes: [{ name: 'Home' }, { name: 'Sheet' }],
    })
  })

  it('presents the sheet for a restored state', async () => {
    await expectSheetPresented({
      index: 1,
      routes: [
        { name: 'Home', params: undefined },
        { name: 'Sheet', params: undefined },
      ],
      type: 'stack',
      routeNames: ['Home', 'Sheet'],
    })
  })
})
