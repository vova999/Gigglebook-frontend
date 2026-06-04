'use client'

import '@/app/vietfam.css'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, Search, User } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { useAuth, usePermission } from '@/contexts/auth-context'
import { getInitials } from '@/lib/utils'
import { navItems, isNavItemActive } from './main-menu'

interface AppBarProps {
  onMenuClick: () => void
}

export function AppBar({ onMenuClick }: AppBarProps) {
  const { logout } = useAuth()
  const pathname = usePathname() ?? ''
  const canUseChat = usePermission('canUseChat')

  // Mock user data - in real app, this would come from auth context
  const userName = 'Demo User'

  const visibleItems = navItems.filter(
    (item) => item.requiresPermission !== 'canUseChat' || canUseChat
  )

  return (
    <header
      className="vietfam sticky top-0 z-50 w-full"
      style={{
        height: '4rem',
        borderBottom: '1px solid var(--vf-border)',
        background: 'var(--vf-bg-elevated)',
      }}
    >
      <div className="flex h-full items-center gap-2 px-4 sm:px-6">
        {/* Menu Button (Mobile) */}
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={onMenuClick}
          aria-label="Toggle menu"
          style={{ color: 'var(--vf-fg-2)' }}
        >
          <Menu className="h-5 w-5" />
        </Button>

        {/* Logo & Title */}
        <Link
          href="/home"
          className="flex items-center gap-2.5"
          style={{ textDecoration: 'none' }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/vietfam/logomark.svg" alt="" width={26} height={26} />
          <span
            className="hidden sm:inline-block"
            style={{
              fontFamily: 'var(--vf-font-display)',
              fontWeight: 500,
              fontSize: 20,
              letterSpacing: '-0.01em',
              color: 'var(--vf-fg-1)',
            }}
          >
            Gramps Web
          </span>
        </Link>

        {/* Horizontal Nav (desktop) */}
        <nav className="ml-6 hidden items-center gap-1 md:flex" aria-label="Primary">
          {visibleItems.map((item) => {
            const active = isNavItemActive(item, pathname)
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                style={{
                  position: 'relative',
                  padding: '8px 12px',
                  borderRadius: 8,
                  fontFamily: 'var(--vf-font-sans)',
                  fontSize: 14,
                  fontWeight: active ? 600 : 450,
                  color: active ? 'var(--vf-accent)' : 'var(--vf-fg-2)',
                  textDecoration: 'none',
                  transition: 'color 140ms var(--vf-ease), background 140ms var(--vf-ease)',
                  whiteSpace: 'nowrap',
                }}
                onMouseOver={(e) => {
                  if (!active) e.currentTarget.style.color = 'var(--vf-fg-1)'
                }}
                onMouseOut={(e) => {
                  if (!active) e.currentTarget.style.color = 'var(--vf-fg-2)'
                }}
              >
                {item.title}
                {active && (
                  <span
                    style={{
                      position: 'absolute',
                      left: 12,
                      right: 12,
                      bottom: -1,
                      height: 2,
                      borderRadius: 2,
                      background: 'var(--vf-accent)',
                    }}
                  />
                )}
              </Link>
            )
          })}
        </nav>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Search Button */}
        <Button
          variant="ghost"
          size="icon"
          asChild
          style={{ color: 'var(--vf-fg-2)' }}
        >
          <Link href="/search" aria-label="Search">
            <Search className="h-5 w-5" />
          </Link>
        </Button>

        {/* User Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-10 w-10 rounded-full">
              <Avatar className="h-9 w-9">
                <AvatarFallback
                  style={{ background: 'var(--lacquer-500)', color: '#fff' }}
                >
                  {getInitials(userName)}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56" align="end" forceMount>
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none">{userName}</p>
                <p className="text-xs leading-none text-muted-foreground">user@example.com</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/settings/user">
                <User className="mr-2 h-4 w-4" />
                Settings
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={logout}>
              Sign Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
