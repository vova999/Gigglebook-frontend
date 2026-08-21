'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { useEffect, useRef, useState } from 'react'
import { Toaster } from 'sonner'
import { AuthProvider } from '@/contexts/auth-context'
import { LocaleProvider } from '@/contexts/locale-context'
import { getActiveHouse, HOUSE_CHANGED_EVENT } from '@/lib/auth/sessions'

function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000, // 1 minute
        gcTime: 5 * 60 * 1000, // 5 minutes
        retry: 1,
        refetchOnWindowFocus: false,
      },
    },
  })
}

export function Providers({ children }: { children: React.ReactNode }) {
  // ONE QueryClient PER HOUSE. Every cached query implicitly belongs to the
  // family space it was fetched from; switching houses swaps the whole
  // client, so family A's cache can never be served to family B — and
  // switching back is instant because A's client (and cache) still exists.
  const clientsRef = useRef(new Map<string, QueryClient>())
  const [houseKey, setHouseKey] = useState<string>('anonymous')

  useEffect(() => {
    const sync = () => setHouseKey(getActiveHouse()?.id ?? 'anonymous')
    sync()
    window.addEventListener(HOUSE_CHANGED_EVENT, sync)
    window.addEventListener('user:loggedin', sync)
    window.addEventListener('user:loggedout', sync)
    return () => {
      window.removeEventListener(HOUSE_CHANGED_EVENT, sync)
      window.removeEventListener('user:loggedin', sync)
      window.removeEventListener('user:loggedout', sync)
    }
  }, [])

  let queryClient = clientsRef.current.get(houseKey)
  if (!queryClient) {
    queryClient = makeQueryClient()
    clientsRef.current.set(houseKey, queryClient)
  }

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        {/* Inside AuthProvider on purpose: switching language remounts what
            LocaleProvider wraps, and the session (and the query cache above
            it) has no business being torn down to change a label. */}
        <LocaleProvider>{children}</LocaleProvider>
        <Toaster position="bottom-left" richColors />
        <ReactQueryDevtools initialIsOpen={false} />
      </AuthProvider>
    </QueryClientProvider>
  )
}
