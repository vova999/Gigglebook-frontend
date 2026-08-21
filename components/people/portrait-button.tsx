'use client'

/**
 * The portrait at the top of a person's profile — and, for anyone who may
 * edit, the way to change it.
 *
 * Photos could only be reached through the full editor before this: open
 * Edit, scroll past names, life events and every note, and the Photos card
 * is the sixth section down. Meanwhile the profile showed no picture at all,
 * so there was nothing to click and nothing to suggest a person could have
 * one. Putting the control on the picture itself is the whole point — you
 * change a photo where you look at it.
 *
 * Viewers without edit rights get the portrait as a plain image, not a
 * button that leads to a refusal.
 */

import * as React from 'react'
import { Camera } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { PersonPortrait } from './person-portrait'
import { PersonPhotos } from './person-photos'
import type { Person } from '@/types/models'
import { t } from '@/lib/i18n'

export function PortraitButton({
  person,
  canEdit,
  refreshing,
  size = 96,
}: {
  person: Person
  canEdit: boolean
  refreshing?: boolean
  size?: number
}) {
  const [open, setOpen] = React.useState(false)
  const count = person.media_list?.length ?? 0

  if (!canEdit) {
    return <PersonPortrait person={person} size={size} className="shrink-0" />
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          className="group relative shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          style={{ width: size, height: size }}
          title={count > 0 ? t('Change photo') : t('Add a photo')}
        >
          <PersonPortrait person={person} size={size} />
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 rounded-full bg-black/55 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
            <Camera className="h-5 w-5" />
            <span className="text-[10px] font-medium leading-none">
              {count > 0 ? t('Change') : t('Add')}
            </span>
          </span>
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>{t('Photos')}</DialogTitle>
          <DialogDescription>
            {t('The first photo is their portrait — the one shown here, in the family list and on their tree card.')}
          </DialogDescription>
        </DialogHeader>
        <PersonPhotos person={person} refreshing={refreshing} />
      </DialogContent>
    </Dialog>
  )
}
