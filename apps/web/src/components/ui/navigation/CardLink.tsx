'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import Link, { useLinkStatus } from 'next/link'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'

const HOVER_INTENT_MS = 100

/** Fades in after 100ms, so a page that opens at once does not flash it */
function PendingOverlay() {
  const { pending } = useLinkStatus()
  if (!pending) return null
  return (
    <span
      role="status"
      aria-label="載入中"
      className="card-pending absolute inset-0 z-30 flex items-center justify-center bg-white/70 dark:bg-black/60"
    >
      <Loader2 className="w-8 h-8 animate-spin text-green-700 dark:text-green-400" />
    </span>
  )
}

interface CardLinkProps {
  href: string
  /** The card's title; it names the link for screen readers */
  children: ReactNode
}

/**
 * Makes a whole card open `href`. Put it around the title, inside a card that
 * is `relative overflow-hidden`; anything else clickable in the card needs
 * `relative z-20`.
 *
 * Prefetches once the pointer rests on the card, not on sight (Next's default):
 * detail pages are generated on first request, the API allows 3 requests per
 * second per route, and all visitors share Vercel's quota. A page of cards, or a
 * pointer sweeping across them, would exhaust it. No touch prefetch for the same
 * reason: scrolling starts with a touch.
 */
export function CardLink({ href, children }: CardLinkProps) {
  const router = useRouter()
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const cancel = () => clearTimeout(timer.current)
  const prepare = () => {
    cancel()
    timer.current = setTimeout(() => router.prefetch(href), HOVER_INTENT_MS)
  }
  useEffect(() => () => clearTimeout(timer.current), [])

  return (
    <Link
      href={href}
      prefetch={false}
      onMouseEnter={prepare}
      onMouseLeave={cancel}
      onFocus={prepare}
      onBlur={cancel}
      onClick={cancel} // the click fetches the page itself; a second request would cost quota
      className="after:absolute after:inset-0 after:z-10 after:content-[''] after:rounded-[inherit] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-green-600"
    >
      {children}
      <PendingOverlay />
    </Link>
  )
}
