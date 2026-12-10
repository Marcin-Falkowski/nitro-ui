import { useLayoutEffect, useMemo } from 'react';
import {
  GestureRecognizerState,
  LongPressGestureRecognizer,
  View,
} from 'nitro-ui-renderer';
import { Text } from './Text';
import {
  createStackNavigator,
  NavigationContainer,
  useNavigation,
  type StackNavigationProp,
} from 'nitro-ui-navigation';

type Routes = { Login: undefined; Home: undefined };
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
      layout={{ paddingHorizontal: 16, paddingVertical: 14, margin: 12 }}
      style={{ background: '#1e66f5', cornerRadius: 6 }}
      gestureRecognizers={[press]}
    >
      {text}
    </Text>
  );
}

function LoginScreen() {
  const navigation = useNavigation<StackNavigationProp<Routes>>();
  return (
    <View layout={{ flex: 1, padding: 24 }} style={{ background: '#f9c2c2' }}>
      <Text layout={{ margin: 12 }}>Login screen content</Text>
      <Button text="Sign in" onTap={() => navigation.replace('Home')} />
    </View>
  );
}

function HomeScreen() {
  return (
    <View layout={{ flex: 1, padding: 24 }} style={{ background: '#bff0c4' }}>
      <Text layout={{ margin: 12 }}>Welcome home content</Text>
    </View>
  );
}

export function App({ onReady }: { onReady: () => void }) {
  useLayoutEffect(onReady, [onReady]);
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Login">
        <Stack.Screen name="Login" component={LoginScreen} options={{ title: 'Login' }} />
        <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'Home' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
