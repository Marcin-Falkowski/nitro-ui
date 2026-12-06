import { it } from './collect'
import { expect } from './expect'
import { render } from './render'
import { createRef } from 'react'
import { createBottomTabNavigator, NavigationContainer } from 'nitro-ui-navigation'
import { Text, type ViewDefinitionMap } from 'nitro-ui-renderer'
import { NavigationTabs } from '../../nitro-ui-navigation/src/specs/NavigationTabs.nitro'

const Tabs = createBottomTabNavigator<{ Home: undefined; Other: undefined }>()
const colors = {
  tabBarActiveTintColor: '#f97316',
  tabBarInactiveTintColor: '#d1d5db',
  tabBarBackgroundColor: '#132238',
  tabBarActiveIndicatorColor: '#334155',
}

it('updates native tab colors after rerender', async () => {
  const label = createRef<ViewDefinitionMap['Text']['view']>()
  function Content() {
    return <Text ref={label}>Tab colors</Text>
  }
  function tree(custom: boolean) {
    return (
      <NavigationContainer>
        <Tabs.Navigator {...(custom ? colors : {})}>
          <Tabs.Screen name="Home" component={Content} />
          <Tabs.Screen name="Other" component={Content} />
        </Tabs.Navigator>
      </NavigationContainer>
    )
  }

  const mounted = await render(tree(false))
  let parent = label.current?.parent
  while (parent !== undefined && !(parent instanceof NavigationTabs)) parent = parent.parent
  if (!(parent instanceof NavigationTabs)) throw new Error('Missing native tab host')

  expect(parent.colors?.activeTint).toBe(undefined)
  expect(parent.colors?.inactiveTint).toBe(undefined)
  expect(parent.colors?.background).toBe(undefined)
  expect(parent.colors?.indicator).toBe(undefined)

  for (let revision = 1; revision <= 15; revision++) {
    await mounted.rerender(tree(revision % 2 === 1))
  }

  expect(parent.colors?.activeTint).toBe(0xf97316ff)
  expect(parent.colors?.inactiveTint).toBe(0xd1d5dbff)
  expect(parent.colors?.background).toBe(0x132238ff)
  expect(parent.colors?.indicator).toBe(0x334155ff)
})
