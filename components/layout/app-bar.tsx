'use client'

import '@/app/vietfam.css'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Bell, Menu, Search, Settings, UserRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { mediaUrl } from '@/lib/api/social/media-url'
import { useAuth, usePermission } from '@/contexts/auth-context'
import { useIdentity, useMyName, useOwnUser } from '@/hooks/use-user'
import { useMySocialProfile } from '@/hooks/use-social'
import { useMergedUnread } from '@/hooks/use-houses'
import { avatarInitial } from '@/lib/identity/avatar'
import { navItems, isNavItemActive } from './main-menu'
import { t } from '@/lib/i18n'

interface AppBarProps {
  onMenuClick: () => void
}

export function AppBar({ onMenuClick }: AppBarProps) {
  const { logout } = useAuth()
  const pathname = usePathname() ?? ''
  const canUseChat = usePermission('canUseChat')

  const userName = useMyName()
  const accountEmail = useIdentity()?.account.email ?? null
  const { data: ownUser } = useOwnUser()
  const { data: socialProfile } = useMySocialProfile()
  // One bell across every family — unread summed over all houses.
  const unread = useMergedUnread()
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
          aria-label={t('Toggle menu')}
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

        {/* No family here, on purpose. The bar is the app's — navigation and
            the account. Which family a page shows, and switching it, live in
            that page's own header (components/layout/family-scope.tsx). */}

        {/* Horizontal Nav (desktop) */}
        <nav className="ml-4 hidden items-center gap-1 md:flex" aria-label={t('Primary')}>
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
                {t(item.title)}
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

        {/* Inviting belongs to ONE family — it lives on that family's page,
            not in the global bar where "which family?" is ambiguous. */}

        {/* Search Button (mobile only — Search lives in the primary nav on desktop) */}
        <Button
          variant="ghost"
          size="icon"
          asChild
          className="md:hidden"
          style={{ color: 'var(--vf-fg-2)' }}
        >
          <Link href="/search" aria-label={t('Search')}>
            <Search className="h-5 w-5" />
          </Link>
        </Button>

        {/* Notifications (passive — full inbox is a later phase) */}
        <Button
          variant="ghost"
          size="icon"
          aria-label={t('Notifications')}
          title={unread > 0 ? `${unread} new` : t('Notifications')}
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
                  {/* Radix keeps the fallback until the image loads, and
                      forever if it errors — graceful degradation is its
                      contract, so no extra state here. */}
                  <AvatarImage src={mediaUrl(socialProfile?.avatarUrl)} alt="" />
                  <AvatarFallback
                    style={{ background: 'var(--lacquer-500)', color: '#fff' }}
                  >
                    {avatarInitial(userName ?? accountEmail ?? '')}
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
                    {userName ?? accountEmail}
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
                <p className="text-sm font-medium leading-none">{userName ?? accountEmail}</p>
                {/* The account email — what Settings shows and what you sign
                    in with; the Gramps email is internal plumbing. */}
                {accountEmail ?? ownUser?.email ? (
                  <p className="text-xs leading-none text-muted-foreground">
                    {accountEmail ?? ownUser?.email}
                  </p>
                ) : null}
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {/* The account's two pages. No family switcher here: switching
                belongs where it visibly changes the page — the chip and the
                page-header selector on scoped pages (lib/family-scope.ts).
                From Home, a global switch would change nothing you can see. */}
            <DropdownMenuItem asChild>
              <Link href="/profile">
                <UserRound className="mr-2 h-4 w-4" />
                {t('Profile')}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/settings">
                <Settings className="mr-2 h-4 w-4" />
                {t('Settings')}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {/* Always the whole account. Per-family sign-out was a leftover
                from signing into each family separately; today one sign-in
                opens them all, so closing just one strands a session the
                user can't reopen without visiting /login. */}
            <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={logout}>
              {t('Sign out')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
