'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Home,
  Search,
  Map,
  GitBranch,
  House,
  Image,
  MessageSquare,
  Settings,
  UserRound,
  Users,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { usePermission } from '@/contexts/auth-context'
import { useHouses } from '@/hooks/use-houses'
import { t } from '@/lib/i18n'

export interface MenuItem {
  title: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  requiresPermission?: 'canAdd' | 'canEdit' | 'canViewPrivate' | 'canManageUsers' | 'canUseChat'
}

// Curated primary navigation — shown in the horizontal top bar (and the mobile
// menu). The full set of destinations was trimmed to these core few; Settings
// remains reachable from the top-right of the app bar. Search took Lists'
// place as the way to find people and records (Lists overlapped with it; DNA
// is out of scope for this phase).
//
// People sits beside Family Tree: Search answers "find this one person", the
// directory answers "who is in here at all" — and it is where a person profile
// belongs, so `isNavItemActive` lights this tab on /people/[handle] too.
//
// `title` is English on purpose: this array is built once at import time, long
// before anyone has chosen a language, so it holds the KEY and the renderer
// asks for the translation — `t(item.title)`.
export const navItems: MenuItem[] = [
  { title: 'Home', href: '/home', icon: Home },
  { title: 'Search', href: '/search', icon: Search },
  { title: 'Map', href: '/map', icon: Map },
  { title: 'People', href: '/people', icon: Users },
  { title: 'Family Tree', href: '/tree', icon: GitBranch },
  { title: 'Photos', href: '/media', icon: Image },
  { title: 'Chat', href: '/chat', icon: MessageSquare, requiresPermission: 'canUseChat' },
]

export function isNavItemActive(item: MenuItem, pathname: string): boolean {
  return pathname === item.href || pathname.startsWith(`${item.href}/`)
}

interface MainMenuProps {
  onItemClick?: () => void
}

export function MainMenu({ onItemClick }: MainMenuProps) {
  const pathname = usePathname()
  const canUseChat = usePermission('canUseChat')
  // The slide-out is the ONLY navigation on a phone, where the family chip,
  // the avatar menu's family rows and Home's "Your families" rail are all
  // hidden or out of reach. Without these links a mobile member can't get to
  // a family's page (and so can't claim their place in the tree or invite
  // anyone) or to their settings at all. EVERY family is listed — a page
  // visit never switches context, so there is no reason to show only the
  // active one.
  const { houses } = useHouses()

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
              <span>{t(item.title)}</span>
            </Link>
          )
        })}
      </div>

      {/* Account-level destinations. Deliberately NOT in `navItems` — the
          app bar renders that same array as the desktop top nav. */}
      <div className="mt-2 space-y-1 border-t pt-3">
        {houses.length > 0 ? (
          <div className="px-3 pb-1 text-[10px] uppercase tracking-widest text-muted-foreground">
            {t('Your families')}
          </div>
        ) : null}
        {houses.map((house) => (
          <Link
            key={house.id}
            href={`/family/${house.id}`}
            onClick={onItemClick}
            className={cn(
              'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
              pathname === `/family/${house.id}`
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
            )}
          >
            {/* A house, not a crowd — People owns the crowd icon now. */}
            <House className="h-4 w-4 shrink-0" />
            <span className="truncate">{house.label}</span>
          </Link>
        ))}
        <Link
          href="/profile"
          onClick={onItemClick}
          className={cn(
            'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
            pathname?.startsWith('/profile')
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
          )}
        >
          <UserRound className="h-4 w-4 shrink-0" />
          <span>{t('Profile')}</span>
        </Link>
        <Link
          href="/settings"
          onClick={onItemClick}
          className={cn(
            'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
            pathname?.startsWith('/settings')
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
          )}
        >
          <Settings className="h-4 w-4 shrink-0" />
          <span>{t('Settings')}</span>
        </Link>
      </div>
    </nav>
  )
}
