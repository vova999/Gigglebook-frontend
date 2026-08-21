'use client'

import { useState } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { t } from '@/lib/i18n'

export interface Column<T> {
  key: string
  title: string | React.ReactNode
  render?: (item: T) => React.ReactNode
  sortable?: boolean
}

interface DataTableProps<T> {
  columns: Column<T>[]
  data: T[]
  isLoading?: boolean
  emptyMessage?: string
  onRowClick?: (item: T) => void
  pageSize?: number
}

export function DataTable<T>({
  columns,
  data,
  isLoading = false,
  emptyMessage = t('No data available'),
  onRowClick,
  pageSize = 20,
}: DataTableProps<T>) {
  // The page ASKED for, which is not always a page that exists: `data` is
  // filtered by the caller, so it can shrink under a reader who is deep in it.
  // Clamping on read (rather than resetting on change) means a filter that
  // cuts the list to 3 rows shows those 3 rows — where before, the slice came
  // back empty while `data.length > 0` kept the "nothing here" message away
  // and `totalPages: 1` removed the controls, leaving a blank table with no
  // way back. Clearing the filter returns the reader to where they were.
  const [requestedPage, setRequestedPage] = useState(1)

  const totalPages = Math.max(1, Math.ceil(data.length / pageSize))
  const currentPage = Math.min(requestedPage, totalPages)
  const startIndex = (currentPage - 1) * pageSize
  const endIndex = startIndex + pageSize
  const currentData = data.slice(startIndex, endIndex)

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    )
  }

  if (data.length === 0) {
    return (
      <div className="flex min-h-[400px] items-center justify-center rounded-lg border border-dashed">
        <p className="text-sm text-muted-foreground">{emptyMessage}</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((column) => (
                <TableHead key={column.key}>{column.title}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {currentData.map((item, index) => (
              <TableRow
                key={index}
                className={onRowClick ? 'cursor-pointer' : ''}
                onClick={() => onRowClick?.(item)}
              >
                {columns.map((column) => (
                  <TableCell key={column.key}>
                    {column.render
                      ? column.render(item)
                      : ((item as Record<string, unknown>)[column.key] as React.ReactNode)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {t('Showing {from} to {to} of {total} results', {
              from: startIndex + 1,
              to: Math.min(endIndex, data.length),
              total: data.length,
            })}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRequestedPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="h-4 w-4" />
              {t('Previous')}
            </Button>
            <div className="flex items-center gap-1">
              <span className="text-sm">
                {t('Page {current} of {total}', { current: currentPage, total: totalPages })}
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRequestedPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
            >
              {t('Next')}
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
