'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Home,
  List,
  Map,
  GitBranch,
  Dna,
  MessageSquare,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { usePermission } from '@/contexts/auth-context'

export interface MenuItem {
  title: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  requiresPermission?: 'canAdd' | 'canEdit' | 'canViewPrivate' | 'canManageUsers' | 'canUseChat'
}

// Curated primary navigation — shown in the horizontal top bar (and the mobile
// menu). The full set of destinations was trimmed to these core few; Search and
// Settings remain reachable from the top-right of the app bar.
export const navItems: MenuItem[] = [
  { title: 'Home', href: '/home', icon: Home },
  { title: 'Lists', href: '/people', icon: List }, // Lists page defaults to people
  { title: 'Map', href: '/map', icon: Map },
  { title: 'Family Tree', href: '/tree', icon: GitBranch },
  { title: 'DNA', href: '/dna', icon: Dna },
  { title: 'Chat', href: '/chat', icon: MessageSquare, requiresPermission: 'canUseChat' },
]

// Pages under which the "Lists" item should read as active.
export const listPages = ['/people', '/families', '/events', '/places', '/sources', '/citations', '/repositories', '/notes', '/media']

export function isNavItemActive(item: MenuItem, pathname: string): boolean {
  if (item.title === 'Lists') return listPages.some((page) => pathname.startsWith(page))
  return pathname === item.href || pathname.startsWith(`${item.href}/`)
}

interface MainMenuProps {
  onItemClick?: () => void
}

export function MainMenu({ onItemClick }: MainMenuProps) {
  const pathname = usePathname()
  const canUseChat = usePermission('canUseChat')

  const visibleItems = navItems.filter(
    (item) => item.requiresPermission !== 'canUseChat' || canUseChat
  )

  return (
    <nav className="flex flex-col gap-2 p-4">
      <div className="space-y-1">
        {visibleItems.map((item) => {
          const isActive = isNavItemActive(item, pathname)
          const Icon = item.icon
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onItemClick}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{item.title}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
