'use client'

import { Home, ChevronLeft, ChevronRight, Settings, User } from 'lucide-react'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { t } from '@/lib/i18n'

interface TreeControlsProps {
  onBack: () => void
  onForward: () => void
  onHome: () => void
  onSettings?: () => void
  canGoBack: boolean
  canGoForward: boolean
  selectedPersonId: string | null
}

export function TreeControls({
  onBack,
  onForward,
  onHome,
  onSettings,
  canGoBack,
  canGoForward,
  selectedPersonId,
}: TreeControlsProps) {
  return (
    <div className="absolute top-4 left-4 z-20 flex gap-2">
      {/* Home button */}
      <Button
        variant="outline"
        size="icon"
        onClick={onHome}
        title={t('Go to home person')}
        className="bg-background"
      >
        <Home className="h-4 w-4" />
      </Button>

      {/* Back button */}
      <Button
        variant="outline"
        size="icon"
        onClick={onBack}
        disabled={!canGoBack}
        title={t('Go back')}
        className="bg-background"
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>

      {/* Forward button */}
      <Button
        variant="outline"
        size="icon"
        onClick={onForward}
        disabled={!canGoForward}
        title={t('Go forward')}
        className="bg-background"
      >
        <ChevronRight className="h-4 w-4" />
      </Button>

      {/* Person details button */}
      {selectedPersonId && (
        <Link href={`/people/${selectedPersonId}`}>
          <Button
            variant="outline"
            size="icon"
            title={t('View person details')}
            className="bg-background"
          >
            <User className="h-4 w-4" />
          </Button>
        </Link>
      )}

      {/* Settings button */}
      {onSettings && (
        <Button
          variant="outline"
          size="icon"
          onClick={onSettings}
          title={t('Tree settings')}
          className="bg-background"
        >
          <Settings className="h-4 w-4" />
        </Button>
      )}
    </div>
  )
}