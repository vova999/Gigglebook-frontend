'use client'

/**
 * The shared chrome for one slice of the person edit page.
 *
 * The page saves PER SECTION, not with one big button: `PUT /api/people/…`
 * replaces the whole record, so each section does its own read-modify-write
 * against the freshest fetch and reports its own success or failure. A card
 * per concern keeps that honest — a failed photo upload can't claim the name
 * change beside it also failed.
 */

import * as React from 'react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

export function EditSection({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: React.ReactNode
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="space-y-5">{children}</CardContent>
    </Card>
  )
}
