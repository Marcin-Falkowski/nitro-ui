import { describe, expect, test } from 'bun:test'
import { processColor } from 'nitro-ui-renderer'

describe('NativeTabsHost color mapping', () => {
  test('encodes configured tab bar colors to NavigationTabs.colors shape', async () => {
    const { NativeTabsHost } = await import('../src/NativeTabsHost')
    const definition = (NativeTabsHost as { definition: { propSetters: Record<string, (tabs: any, value: any) => void> } }).definition
    const setColors = definition.propSetters.colors
    const tabs: { colors?: any } = {}

    setColors(tabs, {
      tabBarActiveTintColor: '#f97316',
      tabBarInactiveTintColor: '#d1d5db',
      tabBarBackgroundColor: '#132238',
      tabBarActiveIndicatorColor: '#334155',
    })

    expect(tabs.colors).toEqual({
      activeTint: processColor('#f97316'),
      inactiveTint: processColor('#d1d5db'),
      background: processColor('#132238'),
      indicator: processColor('#334155'),
    })
  })

  test('clears all native colors when props become undefined', async () => {
    const { NativeTabsHost } = await import('../src/NativeTabsHost')
    const definition = (NativeTabsHost as { definition: { propSetters: Record<string, (tabs: any, value: any) => void> } }).definition
    const setColors = definition.propSetters.colors
    const tabs: { colors?: any } = {}

    setColors(tabs, {
      tabBarActiveTintColor: '#f97316',
      tabBarInactiveTintColor: '#d1d5db',
      tabBarBackgroundColor: '#132238',
      tabBarActiveIndicatorColor: '#334155',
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
