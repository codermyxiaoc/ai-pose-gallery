import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createRouter, RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ThemeProvider } from '@/components/theme/ThemeProvider'
import { initI18n } from '@/i18n'
import { StudioProvider } from '@/store/studioStore'
import { routeTree } from './routeTree.gen'
import './index.css'
import './notifications.css'

const REMOVED_OUTFIT_KEYS = ['pose-atlas.outfit-draft.', 'pose-atlas.outfit-layout.v1', 'outfit-studio:', 'wardrobe-', 'pose-atlas-outfits-changed']

function removeDeletedOutfitData() {
  try {
    for (let index = localStorage.length - 1; index >= 0; index--) {
      const key = localStorage.key(index)
      if (key && REMOVED_OUTFIT_KEYS.some((prefix) => key === prefix || key.startsWith(prefix))) localStorage.removeItem(key)
    }
    const request = indexedDB.open('pose_atlas_studio_db')
    request.onsuccess = () => {
      const db = request.result
      if (!db.objectStoreNames.contains('kv_store')) return db.close()
      const tx = db.transaction('kv_store', 'readwrite')
      const store = tx.objectStore('kv_store')
      const cursor = store.openKeyCursor()
      cursor.onsuccess = () => {
        const key = cursor.result?.key
        if (typeof key === 'string' && REMOVED_OUTFIT_KEYS.some((prefix) => key === prefix || key.startsWith(prefix))) store.delete(key)
        cursor.result?.continue()
      }
      tx.oncomplete = () => db.close()
    }
  } catch { /* Storage may be unavailable in private browsing. */ }
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: Infinity,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: 'intent',
  defaultPreloadStaleTime: 0,
  scrollRestoration: true,
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
  interface StaticDataRouteOption {
    title?: string
  }
}

// 默认中文无需等待；选择了英文 / 泰文时先加载对应文案再渲染
removeDeletedOutfitData()
void initI18n().finally(() => createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <StudioProvider>
          <RouterProvider router={router} />
        </StudioProvider>
      </QueryClientProvider>
    </ThemeProvider>
  </StrictMode>
))
