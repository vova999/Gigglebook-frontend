'use client'

import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { MainMenu } from './main-menu'
import { t } from '@/lib/i18n'

interface SidebarProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export function Sidebar({ open, onOpenChange }: SidebarProps) {
  // Navigation now lives in the horizontal top bar on desktop; this remains as the
  // mobile-only slide-out menu, opened from the app bar's hamburger button.
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-[280px] p-0 md:hidden">
        <SheetHeader className="border-b px-4 py-3">
          <SheetTitle className="text-left font-heading">{t('Menu')}</SheetTitle>
        </SheetHeader>
        <div className="h-full overflow-y-auto">
          <MainMenu onItemClick={() => onOpenChange?.(false)} />
        </div>
      </SheetContent>
    </Sheet>
  )
}
