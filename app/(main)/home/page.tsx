'use client'

import '@/app/vietfam.css'
import Link from 'next/link'
import { Network, Users, Image as ImageIcon, MapPin, ArrowUpRight } from 'lucide-react'

const RECORD = [
  { href: '/tree', label: 'The family tree', note: 'Relationships & ancestor fan', icon: Network },
  { href: '/people', label: 'People', note: 'Everyone in the record', icon: Users },
  { href: '/map', label: 'Places', note: 'Where the family has lived', icon: MapPin },
  { href: '/blog', label: 'Stories & photos', note: 'What has been written down', icon: ImageIcon },
]

export default function HomePage() {
  return (
    <div className="vietfam" style={{ borderRadius: 16, padding: '64px 40px 56px', minHeight: 'calc(100vh - 8rem)' }}>
      <div style={{ maxWidth: 760, margin: '0 auto' }}>
        {/* Eyebrow */}
        <div className="vf-section-mark" style={{ marginBottom: 28 }}>
          Họ Nguyễn · Held in remembrance
        </div>

        {/* Greeting */}
        <h1
          className="vf-display"
          style={{ fontSize: 64, margin: '0 0 18px' }}
        >
          Chào buổi sáng.
        </h1>
        <p className="vf-lede" style={{ margin: '0 0 40px', maxWidth: 540 }}>
          A quiet place to keep the family — the names, the dates, and how everyone
          is held together. Begin with the tree.
        </p>

        {/* Record links */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14 }}>
          {RECORD.map(({ href, label, note, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                padding: '20px 22px',
                background: 'var(--vf-bg-elevated)',
                border: '1px solid var(--vf-border)',
                borderRadius: 12,
                textDecoration: 'none',
                boxShadow: 'var(--vf-shadow-xs)',
                transition: 'all 220ms var(--vf-ease)',
              }}
              className="vf-record-card"
            >
              <span
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 10,
                  flex: '0 0 auto',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'var(--vf-bg-subtle)',
                  color: 'var(--lacquer-600)',
                }}
              >
                <Icon size={20} strokeWidth={1.6} />
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontFamily: 'var(--vf-font-display)', fontWeight: 500, fontSize: 19, color: 'var(--vf-fg-1)', lineHeight: 1.2 }}>
                  {label}
                </span>
                <span style={{ fontSize: 12.5, color: 'var(--vf-fg-3)' }}>{note}</span>
              </span>
              <ArrowUpRight size={16} style={{ color: 'var(--vf-fg-4)' }} />
            </Link>
          ))}
        </div>

        {/* Footer line */}
        <div
          style={{
            marginTop: 48,
            paddingTop: 20,
            borderTop: '1px solid var(--vf-border)',
            fontFamily: 'var(--vf-font-mono)',
            fontSize: 9,
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            color: 'var(--bronze-500)',
          }}
        >
          VietFam · Your record, exportable always · MMXXVI
        </div>
      </div>
    </div>
  )
}
