'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronDown, Download, LogOut, Menu, Monitor, UserRound, X } from 'lucide-react'
import { homeForRole, useAuth } from '@/lib/auth/AuthProvider'
import { KioskLogo } from '@/kiosk/components/Logo'
import { Badge } from '@/components/site/primitives'
import { cn } from '@/lib/utils'

const NAV = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About' },
  { href: '/how-it-works', label: 'How it works' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/locations', label: 'Locations' },
  { href: '/faq', label: 'FAQ' },
  { href: '/contact', label: 'Contact' },
] as const

const RESOURCES = [
  { href: '/resources/cebu-pitch', label: 'Smart Print PowerPoint' },
  { href: '/resources/empathy-journey-map', label: 'Empathy Journey Map' },
  { href: '/resources/problem-tree', label: 'Problem Tree' },
  { href: '/resources/bmc', label: 'Business Model Canvas' },
  { href: '/resources/vpc', label: 'Value Proposition Canvas' },
  { href: '/resources/comparative-matrix', label: 'Comparative Matrix' },
] as const

export function PublicHeader() {
  const { user, signOut } = useAuth()
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const accountRef = useRef<HTMLDivElement | null>(null)
  const resourcesRef = useRef<HTMLDetailsElement | null>(null)

  useEffect(() => {
    if (resourcesRef.current) resourcesRef.current.open = false
  }, [pathname])

  useEffect(() => {
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (resourcesRef.current && !resourcesRef.current.contains(event.target as Node)) {
        resourcesRef.current.open = false
      }
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && resourcesRef.current) resourcesRef.current.open = false
    }
    window.addEventListener('pointerdown', closeOnOutsideClick)
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      window.removeEventListener('pointerdown', closeOnOutsideClick)
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [])

  useEffect(() => {
    if (!accountOpen) return
    const onDown = (e: PointerEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) setAccountOpen(false)
    }
    window.addEventListener('pointerdown', onDown)
    return () => window.removeEventListener('pointerdown', onDown)
  }, [accountOpen])

  return (
    <header className="sticky top-0 z-40 border-b-[3px] border-black bg-kpaper">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-3 px-4 sm:h-[72px] sm:px-6 xl:grid xl:grid-cols-[auto_minmax(0,1fr)_auto]">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Smart Print home">
          <KioskLogo className="size-10 sm:size-11" alt="" />
          <span className="hidden font-display text-lg font-bold leading-none tracking-tight min-[420px]:inline sm:text-xl">
            SMART
            <span className="kb-lime ml-1 inline-block rotate-1 rounded-md border-2 border-black px-1.5 py-0.5">
              PRINT
            </span>
          </span>
        </Link>

        <nav aria-label="Site sections" className="hidden w-full items-center justify-center gap-0.5 xl:flex">
          {NAV.map((item) => {
            const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'rounded-lg px-3 py-2 font-display text-sm font-bold transition-colors',
                  active ? 'bg-black text-white' : 'hover:bg-klime',
                )}
              >
                {item.label}
              </Link>
            )
          })}
          <details ref={resourcesRef} className="group relative">
            <summary className={cn(
              'flex cursor-pointer list-none select-none items-center gap-1 rounded-lg px-3 py-2 font-display text-sm font-bold transition-colors marker:hidden hover:bg-klime [&::-webkit-details-marker]:hidden',
              pathname.startsWith('/resources/') && 'bg-black text-white hover:bg-black',
            )}>
              Resources <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <div className="absolute right-0 top-[calc(100%+10px)] z-50 w-72 rounded-xl border-[3px] border-black bg-kpaper p-2 shadow-[5px_5px_0_#000]">
              {RESOURCES.map((item) => (
                <Link key={item.href} href={item.href} aria-current={pathname === item.href ? 'page' : undefined}
                  onClick={() => { if (resourcesRef.current) resourcesRef.current.open = false }}
                  className="block rounded-lg px-3 py-2.5 font-display text-sm font-bold hover:bg-klime focus-visible:bg-klime">
                  {item.label}
                </Link>
              ))}
            </div>
          </details>
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
          <NBDownloadLink className="hidden md:inline-flex" />

          {user ? (
            <div className="relative" ref={accountRef}>
              <button
                type="button"
                onClick={() => setAccountOpen((v) => !v)}
                aria-expanded={accountOpen}
                aria-haspopup="menu"
                className="flex min-h-11 items-center gap-2 rounded-xl border-[3px] border-black bg-white px-3 font-display text-sm font-bold shadow-[3px_3px_0_#000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_#000]"
              >
                <span className="flex size-7 items-center justify-center rounded-lg bg-kblue border-2 border-black">
                  <UserRound className="size-4" strokeWidth={2.5} aria-hidden />
                </span>
                <span className="hidden max-w-28 truncate sm:inline">{user.name}</span>
                <ChevronDown className="size-4" strokeWidth={2.5} aria-hidden />
              </button>

              {accountOpen ? (
                <div
                  role="menu"
                  className="absolute right-0 top-[calc(100%+10px)] w-64 rounded-2xl border-[3px] border-black bg-white p-3 shadow-[6px_6px_0_#000]"
                >
                  <p className="truncate px-1 font-display text-base font-bold">{user.name}</p>
                  <p className="mb-3 mt-0.5 truncate px-1 text-xs font-semibold text-black/55">{user.email}</p>
                  <div className="mb-3 px-1">
                    <Badge tone={user.role === 'admin' ? 'coral' : 'blue'}>
                      {user.role === 'admin' ? 'Admin' : 'Operator'}
                    </Badge>
                  </div>
                  <Link
                    role="menuitem"
                    href={homeForRole(user.role)}
                    className="flex min-h-12 items-center gap-2.5 rounded-xl border-[3px] border-black bg-klime px-3 font-display text-sm font-bold shadow-[3px_3px_0_#000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_#000]"
                  >
                    <Monitor className="size-4" strokeWidth={2.5} aria-hidden />
                    Go to dashboard
                  </Link>
                  <button
                    role="menuitem"
                    type="button"
                    onClick={() => {
                      setAccountOpen(false)
                      void signOut()
                    }}
                    className="mt-2 flex min-h-12 w-full items-center gap-2.5 rounded-xl border-[3px] border-black bg-white px-3 font-display text-sm font-bold shadow-[3px_3px_0_#000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_#000]"
                  >
                    <LogOut className="size-4" strokeWidth={2.5} aria-hidden />
                    Sign out
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <Link
              href="/login"
              className="flex min-h-11 items-center rounded-xl border-[3px] border-black bg-black px-4 font-display text-sm font-bold text-white shadow-[3px_3px_0_#000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_#000]"
            >
              Sign in
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={menuOpen}
            className="flex size-11 items-center justify-center rounded-xl border-[3px] border-black bg-white shadow-[3px_3px_0_#000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_#000] xl:hidden"
          >
            <Menu className="size-5" strokeWidth={2.5} aria-hidden />
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen ? (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/50" onClick={() => setMenuOpen(false)} role="presentation">
          <div
            className="kb-scroll ml-auto flex h-full w-full max-w-sm flex-col overflow-y-auto border-l-[3px] border-black bg-kpaper"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Site menu"
          >
            <div className="flex items-center justify-between border-b-[3px] border-black px-4 py-3.5">
              <span className="font-display text-lg font-bold">Menu</span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="flex size-11 items-center justify-center rounded-xl border-[3px] border-black bg-white shadow-[3px_3px_0_#000] active:translate-x-0.5 active:translate-y-0.5"
              >
                <X className="size-5" strokeWidth={2.5} aria-hidden />
              </button>
            </div>
            <nav aria-label="Site sections" className="flex flex-col gap-2 p-4">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-14 items-center rounded-xl border-[3px] border-black bg-white px-4 font-display text-base font-bold shadow-[4px_4px_0_#000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[2px_2px_0_#000]"
                >
                  {item.label}
                </Link>
              ))}
              <details className="group">
                <summary className="flex min-h-14 cursor-pointer list-none select-none items-center justify-between rounded-xl border-[3px] border-black bg-white px-4 font-display text-base font-bold shadow-[4px_4px_0_#000] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 [&::-webkit-details-marker]:hidden">
                  Resources <ChevronDown className="size-5 transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <ul className="ml-6 mt-3 border-l-2 border-black/50 pl-4">
                  {RESOURCES.map((item) => (
                    <li key={item.href} className="relative before:absolute before:-left-4 before:top-1/2 before:w-3 before:border-t-2 before:border-black/50">
                      <Link href={item.href} aria-current={pathname === item.href ? 'page' : undefined}
                        onClick={() => setMenuOpen(false)}
                        className={cn(
                          'flex min-h-11 items-center rounded-lg px-3 py-2 font-display text-sm font-bold hover:bg-klime focus-visible:bg-klime focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2',
                          pathname === item.href && 'bg-klime',
                        )}>
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
              <NBDownloadLink className="mt-2" onNavigate={() => setMenuOpen(false)} />
              {user ? (
                <Link
                  href={homeForRole(user.role)}
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-14 items-center rounded-xl border-[3px] border-black bg-kblue px-4 font-display text-base font-bold shadow-[4px_4px_0_#000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[2px_2px_0_#000]"
                >
                  <Monitor className="mr-2 size-5" strokeWidth={2.5} aria-hidden />
                  Go to dashboard
                </Link>
              ) : null}
            </nav>
          </div>
        </div>
      ) : null}
    </header>
  )
}

function NBDownloadLink({ className, onNavigate }: { className?: string; onNavigate?: () => void }) {
  return (
    <Link
      href="/kiosk"
      onClick={onNavigate}
      className={cn(
        'flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border-[3px] border-black bg-klime px-4 font-display text-sm font-bold shadow-[3px_3px_0_#000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_#000]',
        className,
      )}
    >
      <Download className="size-4" strokeWidth={2.5} aria-hidden />
      Download kiosk app
    </Link>
  )
}
