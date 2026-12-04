import type { StackNavigationProp, StackNavigationEventMap } from './index'

type Routes = { Sheet: undefined }

declare const navigation: StackNavigationProp<Routes, 'Sheet'>

navigation.addListener('selectedDetentIdentifierChange', (event) => {
  const id: string | undefined = event.data.selectedDetentIdentifier
  void id
})

navigation.addListener('bottomSheetStateChange', (event) => {
  const state: StackNavigationEventMap['bottomSheetStateChange']['data']['state'] = event.data.state
  void state
})
