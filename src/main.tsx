import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import './styles/fonts.ts'
import './styles/base.css'
import './styles/legacy.css'
import './styles/a11y.css'
import './styles/words.css'
import './styles/views.css'

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element')

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
