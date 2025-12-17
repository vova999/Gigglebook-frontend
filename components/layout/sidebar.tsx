'use client'

import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { MainMenu } from './main-menu'

interface SidebarProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export function Sidebar({ open, onOpenChange }: SidebarProps) {
  return (
    <>
      {/* Mobile Sidebar (Sheet) */}
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="left" className="w-[280px] p-0">
          <SheetHeader className="border-b px-4 py-3">
            <SheetTitle className="text-left font-heading">Menu</SheetTitle>
          </SheetHeader>
          <div className="h-full overflow-y-auto">
            <MainMenu onItemClick={() => onOpenChange?.(false)} />
          </div>
        </SheetContent>
      </Sheet>

      {/* Desktop Sidebar */}
      <aside className="hidden w-[280px] border-r bg-background md:block">
        <div className="sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">
          <MainMenu />
        </div>
      </aside>
    </>
  )
}
