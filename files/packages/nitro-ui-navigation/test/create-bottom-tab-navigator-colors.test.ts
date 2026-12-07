import { describe, expect, mock, test } from 'bun:test'

mock.module('@react-navigation/core', () => {
  return {
    createNavigatorFactory: (component: unknown) => component,
    useNavigationBuilder: (...args: unknown[]) => {
      ;(globalThis as any).__navBuilderArgs = args
      return {
        state: { index: 0, routes: [] },
        navigation: {},
        descriptors: {},
        render: (content: unknown) => content,
      }
    },
  }
})

mock.module('@react-navigation/routers', () => ({
  TabActions: {},
  TabRouter: Symbol.for('TabRouter'),
}))

mock.module('nitro-ui-renderer', () => ({
  processColor: (value: string | number) => value,
  registerView: (_name: string, _getView: unknown, propSetters: Record<string, (view: any, value: any) => void>) => ({ definition: { propSetters } }),
  viewPropsSetters: {},
  useRootContext: () => ({})
}))

mock.module('../src/StackScreen', () => ({ StackScreen: (props: any) => props.children }))
mock.module('../src/specs/NavigationTabs.nitro', () => ({ NavigationTabs: class NavigationTabs {} }))
mock.module('../src/specs/NavigationScreen.nitro', () => ({}))

describe('createBottomTabNavigator color props', () => {
  test('does not pass tab bar color props into TabRouter options', async () => {
    const mod = await import('../src/createBottomTabNavigator')
    const BottomTabNavigator = (mod as any).createBottomTabNavigator

    BottomTabNavigator({
      children: null,
      tabBarActiveTintColor: '#f97316',
      tabBarInactiveTintColor: '#d1d5db',
      tabBarBackgroundColor: '#132238',
      tabBarActiveIndicatorColor: '#334155',
      initialRouteName: 'Home',
    })

    const [, navigatorProps] = (globalThis as any).__navBuilderArgs
    expect(navigatorProps).toEqual({ children: null, initialRouteName: 'Home' })
    expect('tabBarActiveTintColor' in navigatorProps).toBe(false)
    expect('tabBarInactiveTintColor' in navigatorProps).toBe(false)
    expect('tabBarBackgroundColor' in navigatorProps).toBe(false)
    expect('tabBarActiveIndicatorColor' in navigatorProps).toBe(false)
  })

  test('NativeTabsHost colors setter encodes and clears every field', async () => {
    const { NativeTabsHost } = await import('../src/NativeTabsHost')
    const setColors = (NativeTabsHost as any).definition.propSetters.colors
    const tabs: { colors?: any } = {}

    setColors(tabs, {
      tabBarActiveTintColor: '#f97316',
      tabBarInactiveTintColor: '#d1d5db',
      tabBarBackgroundColor: '#132238',
      tabBarActiveIndicatorColor: '#334155',
    })
    expect(tabs.colors).toEqual({
      activeTint: '#f97316',
      inactiveTint: '#d1d5db',
      background: '#132238',
      indicator: '#334155',
    })

    setColors(tabs, {
      tabBarActiveTintColor: undefined,
      tabBarInactiveTintColor: undefined,
      tabBarBackgroundColor: undefined,
      tabBarActiveIndicatorColor: undefined,
    })
    expect(tabs.colors).toEqual({
      activeTint: undefined,
      inactiveTint: undefined,
      background: undefined,
      indicator: undefined,
    })
  })
})
