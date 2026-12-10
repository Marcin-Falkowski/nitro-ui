import { createRef, useLayoutEffect } from 'react'
import { expect, render } from 'nitro-ui-harness'
import { createBottomTabNavigator, NavigationContainer, useBottomTabBarHeight } from 'nitro-ui-navigation'
import { Text, type ViewDefinitionMap } from 'nitro-ui-renderer'
import homeIcon from '../assets/home.svg'

type TextRef = ViewDefinitionMap['Text']['view']

const Tabs = createBottomTabNavigator<{ First: undefined; Second: undefined }>()

function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => { resolve() })
  })
}

function Second() {
  return <Text>Second tab</Text>
}

/**
 * Mounts a bottom tab navigator whose first screen reads the tab bar height, and ends when the height of the laid out
 * native bar has reached that screen.
 */
export async function prepareBottomTabBarHeight() {
  const tree = await render(null)
  const label = createRef<TextRef>()
  let onHeight: ((height: number) => void) | undefined
  const reported = new Promise<number>((resolve) => { onHeight = resolve })

  function First() {
    const height = useBottomTabBarHeight()
    useLayoutEffect(() => {
      if (height > 0) onHeight?.(height)
    }, [height])
    return <Text ref={label}>{`${height}`}</Text>
  }

  const fixture = (
    <NavigationContainer>
      <Tabs.Navigator>
        <Tabs.Screen name="First" component={First} options={{ tabBarIcon: homeIcon }} />
        <Tabs.Screen name="Second" component={Second} options={{ tabBarIcon: homeIcon }} />
      </Tabs.Navigator>
    </NavigationContainer>
  )
  await nextFrame()
  let height = 0

  return {
    async run() {
      await tree.rerender(fixture)
      height = await reported
    },
    verify() {
      const text = label.current
      if (text === null || text.parent === undefined) throw new Error('Did not mount the first tab')
      expect(height).toBeGreaterThan(0)
      expect(text.text).toBe(`${height}`)
    },
  }
}
