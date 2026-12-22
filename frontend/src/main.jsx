import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource/barlow/latin-400.css'
import '@fontsource/barlow/latin-600.css'
import '@fontsource/barlow-semi-condensed/latin-600.css'
import '@fontsource/barlow-semi-condensed/latin-700.css'
import '@fontsource/noto-sans-devanagari/devanagari-700.css'
import './styles/base.css'
import './styles/station.css'
import './styles/ticket.css'
import './styles/board.css'
import App from './App'
import { RailProvider } from './store'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <RailProvider>
        <App />
      </RailProvider>
    </BrowserRouter>
  </StrictMode>,
)
