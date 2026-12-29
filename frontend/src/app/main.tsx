import { Provider } from 'react-redux'
import { store } from './store'
import { clearLists } from '../features/browse'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { server } from '../shared/api/store'
import { setToken } from '../shared/api/client'
import '@fontsource-variable/manrope'

import './style.css'
import './workspace.css'
import './compact.css'
import { Router } from './router'
window.addEventListener('session-ended', () => {
  setToken('')
  store.dispatch(clearLists())
  store.dispatch(server.util.resetApiState())
})
if (typeof BroadcastChannel !== 'undefined') {
  const accounts = new BroadcastChannel('next-step-account')
  window.addEventListener('account-changed', () => accounts.postMessage('changed'))
  accounts.onmessage = () => {
    store.dispatch(server.util.resetApiState())
    store.dispatch(clearLists())
    location.reload()
  }
}
createRoot(document.getElementById('root')!).render(
  <Provider store={store}>
    <BrowserRouter basename={location.pathname.match(/^\/max\/[a-f0-9-]{36}/)?.[0] ?? '/'}>
      <Router />
    </BrowserRouter>
  </Provider>,
)
