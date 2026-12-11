import { useLayoutEffect, useMemo } from 'react';
import {
  GestureRecognizerState,
  LongPressGestureRecognizer,
  View,
} from 'nitro-ui-renderer';
import {
  createStackNavigator,
  NavigationContainer,
  useNavigation,
  type StackNavigationProp,
} from 'nitro-ui-navigation';
import { Text } from './Text';

type Routes = { Source: undefined; Detail: undefined };
const Stack = createStackNavigator<Routes>();

function Button({ text, onTap }: { text: string; onTap: () => void }) {
  const press = useMemo(() => {
    const g = new LongPressGestureRecognizer();
    g.minimumPressDuration = 0;
    g.onLongPress = ({ state }) => {
      if (state === GestureRecognizerState.Ended) onTap();
    };
    return g;
  }, [onTap]);
  return (
    <Text
      layout={{ paddingHorizontal: 16, paddingVertical: 12, margin: 12 }}
      style={{ background: 'rgba(120,120,128,0.2)', cornerRadius: 4 }}
      gestureRecognizers={[press]}
    >
      {text}
    </Text>
  );
}

function SourceScreen() {
  const navigation = useNavigation<StackNavigationProp<Routes>>();
  return (
    <View layout={{ flex: 1, padding: 20 }}>
      <Text layout={{ margin: 12 }}>Shared source ready</Text>
      <View
        {...({ sharedElementId: 'cover' } as any)}
        layout={{ width: 140, height: 90, justifyContent: 'center', alignItems: 'center', margin: 12 }}
        style={{ background: '#e000e0' }}
      >
        <Text style={{ background: '#00c000' }}>COVER LABEL</Text>
      </View>
      <Button text="Open cover" onTap={() => navigation.push('Detail')} />
    </View>
  );
}

function DetailScreen() {
  return (
    <View
      layout={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}
      style={{ background: '#e000e0' }}
    >
      <Text style={{ background: '#00c000' }}>COVER LABEL</Text>
      <Text layout={{ marginTop: 16 }}>Detail cover ready</Text>
    </View>
  );
}

export function App({ onReady }: { onReady: () => void }) {
  useLayoutEffect(onReady, [onReady]);
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Source">
        <Stack.Screen name="Source" component={SourceScreen} options={{ title: 'Source' }} />
        <Stack.Screen
          name="Detail"
          component={DetailScreen}
          options={{ title: 'Detail', sharedElementId: 'cover' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
