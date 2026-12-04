import { createStackNavigator, NavigationContainer } from 'nitro-ui-navigation'
import { ChatListScreen, ChatPhotoScreen, ChatProvider, ChatPreview, ChatScreen, getConversation, useChatPreviewMenu, type ChatRoutes } from './Chat'

const Stack = createStackNavigator<ChatRoutes>()

function ChatNavigator() {
  const chatMenu = useChatPreviewMenu()
  return (
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen name="Chats" component={ChatListScreen} />
        <Stack.Screen
          name="Chat"
          component={ChatScreen}
          options={({ route }) => ({
            title: getConversation(route.params.chatId)?.name ?? 'Chat',
            preview: { component: () => ChatPreview, menu: () => chatMenu(route.params.chatId) },
          })}
        />
        <Stack.Screen
          name="ChatPhoto"
          component={ChatPhotoScreen}
          options={({ route }) => ({ title: 'Photo', sharedElementId: route.params.sharedElementId })}
        />
      </Stack.Navigator>
    </NavigationContainer>
  )
}

export function App() {
  return (
    <ChatProvider>
      <ChatNavigator />
    </ChatProvider>
  )
}
