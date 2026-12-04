import { createStackNavigator, NavigationContainer } from 'nitro-ui-navigation'
import { ChatListScreen, ChatPhotoScreen, ChatProvider, ChatScreen, getConversation, type ChatRoutes } from './Chat'

const Stack = createStackNavigator<ChatRoutes>()

export function App() {
  return (
    <ChatProvider>
      <NavigationContainer>
        <Stack.Navigator>
          <Stack.Screen name="Chats" component={ChatListScreen} />
          <Stack.Screen
            name="Chat"
            component={ChatScreen}
            options={({ route }) => ({ title: getConversation(route.params.chatId)?.name ?? 'Chat' })}
          />
          <Stack.Screen
            name="ChatPhoto"
            component={ChatPhotoScreen}
            options={({ route }) => ({ title: 'Photo', sharedElementId: route.params.sharedElementId })}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </ChatProvider>
  )
}
