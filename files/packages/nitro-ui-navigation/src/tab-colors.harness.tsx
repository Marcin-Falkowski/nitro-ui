import { createRef } from 'react'
import { createBottomTabNavigator, NavigationContainer } from './index'
import { it } from '../../nitro-ui-harness/src/collect'
import { expect } from '../../nitro-ui-harness/src/expect'
import { render } from '../../nitro-ui-harness/src/render'
import { Text, type ViewDefinitionMap } from 'nitro-ui-renderer'
import { NavigationTabs } from './specs/NavigationTabs.nitro'

const Tabs = createBottomTabNavigator<{ Home: undefined; Other: undefined }>()
const colors = {
  tabBarActiveTintColor: '#f97316',
  tabBarInactiveTintColor: '#d1d5db',
  tabBarBackgroundColor: '#132238',
  tabBarActiveIndicatorColor: '#334155',
}

it('applies and clears native tab colors on rerender', async () => {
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

  await mounted.rerender(tree(true))
  expect(parent.colors?.activeTint).toBe(0xf97316ff)
  expect(parent.colors?.inactiveTint).toBe(0xd1d5dbff)
  expect(parent.colors?.background).toBe(0x132238ff)
  expect(parent.colors?.indicator).toBe(0x334155ff)

  await mounted.rerender(tree(false))
  expect(parent.colors?.activeTint).toBe(undefined)
  expect(parent.colors?.inactiveTint).toBe(undefined)
  expect(parent.colors?.background).toBe(undefined)
  expect(parent.colors?.indicator).toBe(undefined)
})
