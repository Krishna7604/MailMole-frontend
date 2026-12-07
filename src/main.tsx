import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import './index.css'
import { router } from './app/router.tsx'

// "ResizeObserver loop completed with undelivered notifications" is a harmless browser
// notice (a resize reaction landed in the next frame), but the dev overlay shows it as a crash.
window.addEventListener(
  'error',
  (e) => {
    if (/ResizeObserver loop/.test(e.message)) e.stopImmediatePropagation();
  },
  true,
)

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Smoothness defaults: avoid refetch storms on every focus/mount
      // (each one was a list flash), and don't hammer slow AI endpoints
      // with 3x retries — one retry, then surface the error with a retry
      // button instead of a spinner.
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      retry: 1,
      refetchOnWindowFocus: true,
    },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)