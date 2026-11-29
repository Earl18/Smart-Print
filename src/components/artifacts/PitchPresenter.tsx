'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, FileDown, Maximize2, X } from 'lucide-react'
import './pitch-presenter.css'

const SLIDE_COUNT = 11
const CONTROLS_IDLE_MS = 4000

export function PitchPresenter({ children }: { children: React.ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null)
  const startRef = useRef<HTMLButtonElement>(null)
  const exitRef = useRef<HTMLButtonElement>(null)
  const wasFullscreen = useRef(false)
  const orientationLocked = useRef(false)
  const controlsTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [presenting, setPresenting] = useState(false)
  const [controlsVisible, setControlsVisible] = useState(true)
  const [slideIndex, setSlideIndex] = useState(0)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState(false)
  const [viewport, setViewport] = useState({ width: 1280, height: 800 })

  const revealControls = useCallback(() => {
    if (controlsTimer.current) clearTimeout(controlsTimer.current)
    setControlsVisible(true)
    controlsTimer.current = setTimeout(() => {
      setControlsVisible(false)
      controlsTimer.current = null
    }, CONTROLS_IDLE_MS)
  }, [])

  const close = useCallback(() => {
    setPresenting(false)
    if (controlsTimer.current) clearTimeout(controlsTimer.current)
    controlsTimer.current = null
    setControlsVisible(true)
    wasFullscreen.current = false
    if (orientationLocked.current) {
      orientationLocked.current = false
      ;(screen.orientation as ScreenOrientation & { unlock?: () => void } | undefined)?.unlock?.()
    }
    if (document.fullscreenElement === rootRef.current) {
      void document.exitFullscreen().catch(() => {})
    }
    requestAnimationFrame(() => startRef.current?.focus())
  }, [])

  const open = () => {
    setSlideIndex(0)
    setPresenting(true)
    revealControls()
    const root = rootRef.current
    if (!root?.requestFullscreen) return
    void root.requestFullscreen().then(async () => {
      wasFullscreen.current = true
      if (document.fullscreenElement !== root || !window.matchMedia('(max-width: 760px) and (orientation: portrait)').matches) return
      const orientation = screen.orientation as ScreenOrientation & { lock?: (mode: string) => Promise<void> } | undefined
      try {
        if (!orientation?.lock) return
        await orientation.lock('landscape')
        if (root.classList.contains('is-presenting') && document.fullscreenElement === root) orientationLocked.current = true
        else orientation.unlock()
      } catch {
        // The CSS landscape layout remains available when orientation lock is unsupported.
      }
    }).catch(() => {})
  }

  const exportPdf = async () => {
    if (exporting) return
    setExporting(true)
    setExportError(false)
    try {
      const slides = rootRef.current?.querySelectorAll<HTMLElement>('.artifact-cebu-pitch .frame .slide')
      if (!slides?.length) throw new Error('No slides found')

      const [{ toBlob }, { PDFDocument }] = await Promise.all([
        import('html-to-image'),
        import('pdf-lib'),
        document.fonts.ready,
      ])
      await Promise.all(Array.from(rootRef.current?.querySelectorAll<HTMLImageElement>('.artifact-cebu-pitch img') ?? []).map(
        (image) => image.decode().catch(() => {}),
      ))

      const pdf = await PDFDocument.create()
      for (const slide of slides) {
        const image = await toBlob(slide, {
          width: 1280,
          height: 720,
          pixelRatio: 1,
          style: { transform: 'none', transformOrigin: 'top left' },
        })
        if (!image) throw new Error('Could not capture slide')
        const embedded = await pdf.embedPng(await image.arrayBuffer())
        const page = pdf.addPage([960, 540])
        page.drawImage(embedded, { x: 0, y: 0, width: 960, height: 540 })
      }

      const bytes = await pdf.save()
      const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }))
      const link = document.createElement('a')
      link.href = url
      link.download = 'Smart Print Powerpoint Presentation.pdf'
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
    } catch (error) {
      console.error('PDF export failed', error)
      setExportError(true)
    } finally {
      setExporting(false)
    }
  }

  useEffect(() => {
    if (!presenting) return
    const measure = () => setViewport({ width: window.innerWidth, height: window.innerHeight })
    measure()
    window.addEventListener('resize', measure)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('resize', measure)
      document.body.style.overflow = previousOverflow
    }
  }, [presenting])

  useEffect(() => () => {
    if (controlsTimer.current) clearTimeout(controlsTimer.current)
  }, [])

  useEffect(() => {
    if (!presenting) return
    const frames = rootRef.current?.querySelectorAll<HTMLElement>('.artifact-cebu-pitch .frame')
    frames?.forEach((frame, index) => {
      frame.dataset.active = String(index === slideIndex)
      frame.setAttribute('aria-hidden', String(index !== slideIndex))
    })
    return () => {
      frames?.forEach((frame) => {
        delete frame.dataset.active
        frame.removeAttribute('aria-hidden')
      })
    }
  }, [presenting, slideIndex])

  useEffect(() => {
    if (!presenting) return
    exitRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        close()
      } else if (event.key === 'ArrowRight' || event.key === 'PageDown' || event.key === ' ') {
        event.preventDefault()
        setSlideIndex((index) => Math.min(index + 1, SLIDE_COUNT - 1))
      } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
        event.preventDefault()
        setSlideIndex((index) => Math.max(index - 1, 0))
      } else if (event.key === 'Home') {
        event.preventDefault()
        setSlideIndex(0)
      } else if (event.key === 'End') {
        event.preventDefault()
        setSlideIndex(SLIDE_COUNT - 1)
      } else if (event.key === 'Tab') {
        const controls = [...(rootRef.current?.querySelectorAll<HTMLButtonElement>('.pitch-side:not(:disabled), .pitch-controls button:not(:disabled), .pitch-controls-reveal') ?? [])]
        const current = controls.indexOf(document.activeElement as HTMLButtonElement)
        const next = (current + (event.shiftKey ? controls.length - 1 : 1)) % controls.length
        controls[next]?.focus()
        event.preventDefault()
      }
    }
    const onFullscreenChange = () => {
      if (document.fullscreenElement === rootRef.current) wasFullscreen.current = true
      else if (wasFullscreen.current) {
        wasFullscreen.current = false
        close()
      }
      measureViewport()
    }
    const measureViewport = () => setViewport({ width: window.innerWidth, height: window.innerHeight })
    window.addEventListener('keydown', onKeyDown)
    document.addEventListener('fullscreenchange', onFullscreenChange)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('fullscreenchange', onFullscreenChange)
    }
  }, [presenting, close])

  const phonePresentation = Math.min(viewport.width, viewport.height) <= 600 && Math.max(viewport.width, viewport.height) <= 1200
  const presentationWidth = phonePresentation ? Math.max(viewport.width, viewport.height) : viewport.width
  const presentationHeight = phonePresentation ? Math.min(viewport.width, viewport.height) : viewport.height
  const scale = Math.min(presentationWidth / 1280, presentationHeight / 720)
  const presentationStyle = {
    '--pitch-scale-x': scale,
    '--pitch-scale-y': scale,
    '--pitch-width': `${1280 * scale}px`,
    '--pitch-height': `${720 * scale}px`,
  } as React.CSSProperties

  return (
    <div ref={rootRef} className={`pitch-presenter${presenting ? ' is-presenting' : ''}`} style={presentationStyle}
      role={presenting ? 'dialog' : undefined} aria-modal={presenting || undefined} aria-label={presenting ? 'Slide presentation' : undefined}>
      <div className="pitch-toolbar">
        <button type="button" onClick={exportPdf} className="pitch-export-button" disabled={exporting}>
          <FileDown size={18} strokeWidth={2.5} aria-hidden="true" />
          {exporting ? 'Exporting PDF…' : 'Export PDF'}
        </button>
        <button ref={startRef} type="button" onClick={open} className="pitch-present-button">
          <Maximize2 size={18} strokeWidth={2.5} aria-hidden="true" />
          Present slides
        </button>
      </div>
      {exportError && <p className="pitch-export-error" role="alert">Couldn&apos;t export the PDF. Please try again.</p>}
      {children}
      {presenting && (
        <>
          <button type="button" className="pitch-side pitch-side--previous"
            onClick={() => setSlideIndex((index) => Math.max(index - 1, 0))}
            disabled={slideIndex === 0} aria-label="Previous slide from left edge" />
          <button type="button" className="pitch-side pitch-side--next"
            onClick={() => setSlideIndex((index) => Math.min(index + 1, SLIDE_COUNT - 1))}
            disabled={slideIndex === SLIDE_COUNT - 1} aria-label="Next slide from right edge" />
          {controlsVisible ? (
            <div className="pitch-controls" role="toolbar" aria-label="Presentation controls">
              <button type="button" onClick={() => { revealControls(); setSlideIndex((index) => Math.max(index - 1, 0)) }}
                disabled={slideIndex === 0} aria-label="Previous slide">
                <ChevronLeft aria-hidden="true" />
              </button>
              <span className="pitch-count" aria-live="polite">{slideIndex + 1} / {SLIDE_COUNT}</span>
              <button type="button" onClick={() => { revealControls(); setSlideIndex((index) => Math.min(index + 1, SLIDE_COUNT - 1)) }}
                disabled={slideIndex === SLIDE_COUNT - 1} aria-label="Next slide">
                <ChevronRight aria-hidden="true" />
              </button>
              <button ref={exitRef} type="button" onClick={close} aria-label="Exit presentation" className="pitch-exit">
                <X aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button type="button" className="pitch-controls-reveal" onClick={revealControls}
              aria-label="Show presentation controls" />
          )}
        </>
      )}
    </div>
  )
}
