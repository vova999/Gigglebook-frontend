'use client'

/**
 * Burn a keeper-issued reset code: set a new password and land signed in.
 * The code arrived from the family's keeper (Zalo, in person) — recovery
 * authority maps to the person who could have re-invited you anyway.
 */

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { resetPassword } from '@/lib/api/social/membership'
import { t } from '@/lib/i18n'

export default function ResetPage() {
  const params = useParams<{ code: string }>()
  const router = useRouter()
  const code = params?.code ?? ''
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    if (password !== confirm) {
      toast.error(t('The passwords do not match'))
      return
    }
    setBusy(true)
    try {
      const identity = await resetPassword(code, password)
      toast.success(t('Welcome back, {name}', { name: identity.account.displayName }))
      router.push('/login') // the account home — families one tap away
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('This code did not work'))
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader className="space-y-1">
        <CardTitle className="text-center text-2xl">{t('Choose a new password')}</CardTitle>
        <CardDescription className="text-center">
          {t("Your family's keeper sent you this link so you can get back in.")}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="new-password">{t('New password')}</Label>
          <Input
            id="new-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm-password">{t('Once more')}</Label>
          <Input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void submit()
            }}
          />
        </div>
        <Button
          className="w-full"
          disabled={busy || password.length < 8 || !confirm}
          onClick={submit}
        >
          {busy ? t('Saving…') : t('Set password & sign in')}
        </Button>
        {password.length > 0 && password.length < 8 ? (
          <p className="text-center text-xs text-muted-foreground">{t('At least 8 characters.')}</p>
        ) : null}
      </CardContent>
    </Card>
  )
}
