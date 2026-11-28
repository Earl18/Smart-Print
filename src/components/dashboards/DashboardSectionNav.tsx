'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { LogOut, Menu, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useAuth } from '@/lib/auth/AuthProvider'
import { cn } from '@/lib/utils'

type Section = { id: string; label: string; icon: LucideIcon }

export function DashboardSectionNav<T extends string>({
  sections,
  activeSection,
  onSelect,
  label,
  className,
}: {
  sections: ReadonlyArray<Section & { id: T }>
  activeSection: T
  onSelect: (id: T) => void
  label: string
  className?: string
}) {
  const { signOut } = useAuth()
  const router = useRouter()
  const [menuOpen, setMenuOpen] = useState(false)
  const [target, setTarget] = useState<HTMLElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const pendingSection = useRef<T | null>(null)
  const reduceMotion = useReducedMotion()
  const duration = reduceMotion ? 0 : 0.26

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setTarget(document.getElementById('dashboard-menu-slot'))
    })
    return () => window.cancelAnimationFrame(frame)
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    closeRef.current?.focus()
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [menuOpen])

  const select = (id: T) => {
    pendingSection.current = id
    setMenuOpen(false)
  }

  const finishClose = () => {
    if (pendingSection.current !== null) {
      onSelect(pendingSection.current)
      pendingSection.current = null
    }
    triggerRef.current?.focus()
  }

  const handleSignOut = async () => {
    await signOut()
    setMenuOpen(false)
    router.replace('/login')
  }

  if (!target) return null

  return createPortal(
    <div className={cn('hidden sm:block', className)}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setMenuOpen(true)}
        aria-label={`Open ${label.toLowerCase()} menu`}
        aria-expanded={menuOpen}
        className="flex size-11 items-center justify-center rounded-xl border-[3px] border-black bg-white shadow-[3px_3px_0_#000]"
      >
        <Menu className="size-5" strokeWidth={2.5} aria-hidden />
      </button>

      <AnimatePresence onExitComplete={finishClose}>
      {menuOpen ? (
        <motion.div
          className="fixed inset-0 z-50 hidden bg-black/50 sm:flex"
          initial={{ backgroundColor: 'rgba(0, 0, 0, 0)' }}
          animate={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}
          exit={{ backgroundColor: 'rgba(0, 0, 0, 0)' }}
          transition={{ duration }}
          onClick={() => setMenuOpen(false)}
          role="presentation"
        >
          <motion.div
            className="kb-scroll ml-auto flex h-full w-full max-w-sm flex-col overflow-y-auto border-l-[3px] border-black bg-kpaper"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration, ease: [0.22, 1, 0.36, 1] }}
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={label}
          >
            <div className="flex items-center justify-between border-b-[3px] border-black px-4 py-3.5">
              <span className="font-display text-lg font-bold">Menu</span>
              <button
                ref={closeRef}
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="flex size-11 items-center justify-center rounded-xl border-[3px] border-black bg-white shadow-[3px_3px_0_#000]"
              >
                <X className="size-5" strokeWidth={2.5} aria-hidden />
              </button>
            </div>
            <nav aria-label={label} className="flex flex-col gap-2 p-4">
              {sections.map(({ id, label: sectionLabel, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => select(id)}
                  aria-current={activeSection === id ? 'page' : undefined}
                  className={cn(
                    'flex min-h-14 items-center gap-3 rounded-xl border-[3px] border-black px-4 text-left font-display text-base font-bold shadow-[4px_4px_0_#000]',
                    activeSection === id ? 'bg-black text-white' : 'bg-white',
                  )}
                >
                  <Icon className="size-5 shrink-0" strokeWidth={2.5} aria-hidden />
                  {sectionLabel}
                </button>
              ))}
            </nav>
            <div className="mt-auto border-t-[3px] border-black p-4">
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="flex min-h-14 w-full items-center gap-3 rounded-xl border-[3px] border-black bg-white px-4 text-left font-display text-base font-bold shadow-[4px_4px_0_#000] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[2px_2px_0_#000]"
              >
                <LogOut className="size-5 shrink-0" strokeWidth={2.5} aria-hidden />
                Sign out
              </button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
      </AnimatePresence>
    </div>,
    target,
  )
}
