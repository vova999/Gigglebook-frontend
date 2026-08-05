'use client'

import '@/app/vietfam.css'
import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Bell, Menu, Search, User } from 'lucide-react'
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
import { useMyName, useOwnUser } from '@/hooks/use-user'
import { useMySocialProfile } from '@/hooks/use-social'
import { useHouses, useMergedUnread } from '@/hooks/use-houses'
import { getInitials } from '@/lib/utils'
import { navItems, isNavItemActive } from './main-menu'
import { FamilyChip } from './family-chip'
import { InviteDialog } from './invite-dialog'

interface AppBarProps {
  onMenuClick: () => void
}

export function AppBar({ onMenuClick }: AppBarProps) {
  const { logout } = useAuth()
  const pathname = usePathname() ?? ''
  const canUseChat = usePermission('canUseChat')

  const userName = useMyName()
  const { data: ownUser } = useOwnUser()
  const { data: socialProfile } = useMySocialProfile()
  // One bell across every family — unread summed over all houses.
  const unread = useMergedUnread()
  const { houses } = useHouses()
  const [inviteOpen, setInviteOpen] = useState(false)
  const identitySubtitle = socialProfile?.genLabel || socialProfile?.city || ''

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
            VietFam
          </span>
        </Link>

        {/* Which family am I in? Always visible; one click to switch. */}
        <div className="ml-1.5">
          <FamilyChip />
        </div>

        {/* Horizontal Nav (desktop) */}
        <nav className="ml-4 hidden items-center gap-1 md:flex" aria-label="Primary">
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

        {/* Invite family — group-style invite link (docs/MEMBERSHIP_DESIGN.md) */}
        <button
          type="button"
          onClick={() => setInviteOpen(true)}
          className="hidden lg:inline-block"
          style={{
            fontSize: 12,
            color: 'var(--vf-fg-2)',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            marginRight: 4,
          }}
        >
          Invite family
        </button>
        <InviteDialog open={inviteOpen} onOpenChange={setInviteOpen} />

        {/* Search Button (mobile only — Search lives in the primary nav on desktop) */}
        <Button
          variant="ghost"
          size="icon"
          asChild
          className="md:hidden"
          style={{ color: 'var(--vf-fg-2)' }}
        >
          <Link href="/search" aria-label="Search">
            <Search className="h-5 w-5" />
          </Link>
        </Button>

        {/* Notifications (passive — full inbox is a later phase) */}
        <Button
          variant="ghost"
          size="icon"
          aria-label="Notifications"
          title={unread > 0 ? `${unread} new` : 'Notifications'}
          style={{ color: 'var(--vf-fg-2)' }}
        >
          <span style={{ position: 'relative', display: 'inline-flex' }}>
            <Bell className="h-5 w-5" />
            {unread > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: -2,
                  right: -3,
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  background: 'var(--lacquer-500)',
                  boxShadow: '0 0 0 2px var(--vf-bg-elevated)',
                }}
              />
            )}
          </span>
        </Button>

        {/* User Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-10 rounded-full px-1.5">
              <span className="flex items-center gap-2">
                <Avatar
                  className="h-9 w-9"
                  style={{
                    boxShadow:
                      '0 0 0 1.5px var(--vf-bg-elevated), 0 0 0 3px var(--jade-500)',
                  }}
                >
                  <AvatarFallback
                    style={{ background: 'var(--lacquer-500)', color: '#fff' }}
                  >
                    {getInitials(userName)}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden md:flex flex-col items-start" style={{ lineHeight: 1.15 }}>
                  <span
                    style={{
                      fontFamily: 'var(--vf-font-display)',
                      fontWeight: 500,
                      fontSize: 14,
                      color: 'var(--vf-fg-1)',
                    }}
                  >
                    {userName}
                  </span>
                  {identitySubtitle && (
                    <span
                      style={{
                        fontFamily: 'var(--vf-font-mono)',
                        fontSize: 9,
                        letterSpacing: '0.16em',
                        color: 'var(--vf-fg-4)',
                        textTransform: 'uppercase',
                      }}
                    >
                      {identitySubtitle}
                    </span>
                  )}
                </span>
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56" align="end" forceMount>
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none">{userName}</p>
                {ownUser?.email && (
                  <p className="text-xs leading-none text-muted-foreground">{ownUser.email}</p>
                )}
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
              {houses.length > 1 ? 'Sign out of this family' : 'Sign Out'}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
