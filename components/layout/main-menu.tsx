'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Home,
  Rss,
  List,
  Map,
  GitBranch,
  Dna,
  MessageSquare,
  History,
  Bookmark,
  CheckSquare,
  Download,
  BookOpen,
  GitCommit,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Separator } from '@/components/ui/separator'
import { usePermission } from '@/contexts/auth-context'

interface MenuItem {
  title: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  requiresPermission?: 'canAdd' | 'canEdit' | 'canViewPrivate' | 'canManageUsers' | 'canUseChat'
}

// Main navigation items matching gramps-web
const mainItems: MenuItem[] = [
  { title: 'Home Page', href: '/home', icon: Home },
  { title: 'Blog', href: '/blog', icon: Rss },
  { title: 'Lists', href: '/people', icon: List }, // Lists page defaults to people
  { title: 'Map', href: '/map', icon: Map },
  { title: 'Family Tree', href: '/tree', icon: GitBranch },
  { title: 'DNA', href: '/dna', icon: Dna },
  { title: 'Chat', href: '/chat', icon: MessageSquare, requiresPermission: 'canUseChat' },
]

// Secondary navigation items (after separator)
const secondaryItems: MenuItem[] = [
  { title: 'History', href: '/recent', icon: History },
  { title: 'Bookmarks', href: '/bookmarks', icon: Bookmark },
  { title: 'Tasks', href: '/tasks', icon: CheckSquare },
  { title: 'Export', href: '/export', icon: Download },
  { title: 'Reports', href: '/reports', icon: BookOpen },
  { title: 'Revisions', href: '/revisions', icon: GitCommit, requiresPermission: 'canViewPrivate' },
]

interface MainMenuProps {
  onItemClick?: () => void
}

export function MainMenu({ onItemClick }: MainMenuProps) {
  const pathname = usePathname()

  const renderMenuItem = (item: MenuItem) => {
    let isActive = pathname === item.href || pathname.startsWith(`${item.href}/`)

    // Special case for Lists - it's active for all entity pages
    if (item.title === 'Lists') {
      const listPages = ['/people', '/families', '/events', '/places', '/sources', '/citations', '/repositories', '/notes', '/media']
      isActive = listPages.some(page => pathname.startsWith(page))
    }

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
  }

  return (
    <nav className="flex flex-col gap-2 p-4">
      {/* Main Navigation */}
      <div className="space-y-1">
        {mainItems.map((item) => {
          // Check permissions if required
          if (item.requiresPermission) {
            const hasPermission = usePermission(item.requiresPermission)
            if (!hasPermission) return null
          }
          return renderMenuItem(item)
        })}
      </div>

      <Separator className="my-2" />

      {/* Secondary Navigation */}
      <div className="space-y-1">
        {secondaryItems.map((item) => {
          // Check permissions if required
          if (item.requiresPermission) {
            const hasPermission = usePermission(item.requiresPermission)
            if (!hasPermission) return null
          }
          return renderMenuItem(item)
        })}
      </div>
    </nav>
  )
}
