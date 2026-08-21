'use client'

/**
 * The shell both account pages share — Profile (who you are) and Settings
 * (how the app works for you). One guard for "no account service" and
 * "signed into a family without an account", one card style, so the two
 * pages read as siblings and neither drifts.
 */

import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { isMembershipAvailable } from '@/lib/api/social/membership'
import { getIdentity, type Identity } from '@/lib/auth/identity'
import { t } from '@/lib/i18n'

export function Section({
  icon,
  title,
  description,
  children,
}: {
  icon: ReactNode
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          {icon}
          {title}
        </CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  )
}

export function AccountPage({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle: string
  /** Rendered once there is an account to show; hands back the identity and a setter for rows that change it. */
  children: (identity: Identity, setIdentity: (next: Identity) => void) => ReactNode
}) {
  const [identity, setIdentity] = useState<Identity | null>(null)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    setIdentity(getIdentity())
    setHydrated(true)
  }, [])

  if (!hydrated) return null

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        <p className="text-muted-foreground">{subtitle}</p>
      </div>

      {!isMembershipAvailable() ? (
        <Card>
          <CardContent className="pt-6 text-sm text-muted-foreground">
            {t('Design mode — no account service configured, so there is nothing to edit here.')}
          </CardContent>
        </Card>
      ) : !identity ? (
        <Card>
          <CardContent className="pt-6 text-sm text-muted-foreground">
            {t('This device is signed into a family directly, without a VietFam account.')}{' '}
            <Link className="underline underline-offset-4" href="/login">
              {t('Go to the sign-in page')}
            </Link>{' '}
            {t('to create one — it keeps all your families under one email.')}
          </CardContent>
        </Card>
      ) : (
        children(identity, setIdentity)
      )}
    </div>
  )
}
