import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'
import './world.css'
import './public-journal.css'
import './couple-canvas.css'
createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>)
