import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from "react-router";
import '@fontsource/libre-caslon-text/400.css'
import '@fontsource/libre-caslon-text/700.css'
import './index.css'

import AppRoutes from './AppRoutes'
import { GlossaryTooltips } from './components/GlossaryTooltips';

const router = createBrowserRouter(AppRoutes());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
    <GlossaryTooltips />
  </StrictMode>,
)

