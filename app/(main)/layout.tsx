'use client'

import { useState } from 'react'
import { usePathname } from 'next/navigation'
import { useRequireAuth } from '@/contexts/auth-context'
import { AppBar } from '@/components/layout/app-bar'
import { Sidebar } from '@/components/layout/sidebar'

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { isAuthenticated, isLoading } = useRequireAuth()
  const pathname = usePathname()

  // The family tree and map are full-bleed canvas experiences — skip the
  // centered container padding so they can fill the viewport. The Living Home
  // owns its own paper background and 3-column grid, so it is full-bleed too.
  const fullBleed =
    pathname?.startsWith('/tree') || pathname === '/home' || pathname === '/map'

  // Show loading while checking authentication
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <svg
            className="mx-auto h-12 w-12 animate-spin text-primary"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
          <p className="mt-4 text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  // If not loading and not authenticated, useRequireAuth will redirect
  // so we just render nothing here
  if (!isAuthenticated) {
    return null
  }

  return (
    <div className="min-h-screen">
      <AppBar onMenuClick={() => setSidebarOpen(true)} />
      {/* Mobile-only slide-out menu; desktop navigation lives in the top bar */}
      <Sidebar open={sidebarOpen} onOpenChange={setSidebarOpen} />
      <main className="min-w-0">
        {fullBleed ? children : <div className="container mx-auto p-6">{children}</div>}
      </main>
    </div>
  )
}
