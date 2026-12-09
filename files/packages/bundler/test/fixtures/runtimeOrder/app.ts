import { sideEffectValue } from './sideEffect'
import { registerApp } from 'nitro-ui-renderer'

function App() {
  return null
}

if (sideEffectValue === 1) registerApp(App)
