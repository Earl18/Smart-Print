'use client'

import { useState } from 'react'
import { ArrowRight, Check, ChevronDown } from 'lucide-react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import './resource-pdf-export.css'

const EXPORT_WIDTH = 1280
const CAPTURE_SCALE = 1.5
const MAX_SECTION_HEIGHT = 1400
const PACKED_PAGE_HEIGHT = 1000
const PAGE_MARGIN = 18

type Range = { start: number; end: number }
type PaperSize = 'a3' | 'long-bond'

async function rasterizeProblemTree(doc: Document, root: HTMLElement) {
  const scene = root.querySelector<SVGSVGElement>('#ptreeScene')
  if (!scene) throw new Error('Could not find the problem tree illustration')
  const deadline = Date.now() + 10000
  while (scene.querySelectorAll('path').length < 20) {
    if (Date.now() > deadline) throw new Error('Problem tree illustration did not load')
    await new Promise((resolve) => setTimeout(resolve, 50))
  }

  const copy = scene.cloneNode(true) as SVGSVGElement
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  copy.setAttribute('width', '1600')
  copy.setAttribute('height', '1400')
  const serialized = new XMLSerializer().serializeToString(copy)
  const source = new Image()
  source.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(serialized)}`
  await source.decode()
  const canvas = doc.createElement('canvas')
  canvas.width = 1600
  canvas.height = 1400
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Could not render the problem tree illustration')
  context.drawImage(source, 0, 0)
  const image = doc.createElement('img')
  image.className = 'scene'
  image.alt = ''
  image.src = canvas.toDataURL('image/png')
  await image.decode()
  scene.replaceWith(image)
}

function pageRanges(root: HTMLElement, paperSize: PaperSize): Range[] {
  const rootTop = root.getBoundingClientRect().top
  const blocks = Array.from(root.children).filter((child): child is HTMLElement =>
    child.classList.contains('hero') || child.tagName === 'SECTION',
  )
  const sections = blocks.flatMap((block) => {
    const box = block.getBoundingClientRect()
    const start = Math.round(box.top - rootTop)
    const end = Math.round(box.bottom - rootTop)
    if (paperSize === 'long-bond' && root.classList.contains('artifact-comparative-matrix') &&
      block === root.querySelector('section:first-of-type')) {
      const scope = block.querySelector('.scope')
      const sources = block.querySelector('.sources')
      if (!scope || !sources) throw new Error('Could not find a safe matrix page break')
      const split = Math.round((scope.getBoundingClientRect().bottom +
        sources.getBoundingClientRect().top) / 2 - rootTop)
      return [{ start, end: split }, { start: split, end }]
    }
    if (end - start <= MAX_SECTION_HEIGHT) return [{ start, end }]

    const children = Array.from(block.querySelector(':scope > .wrap')?.children ?? [])
    const gaps = children.slice(0, -1).map((child, index) => {
      const bottom = child.getBoundingClientRect().bottom
      const nextTop = children[index + 1].getBoundingClientRect().top
      return Math.round((bottom + nextTop) / 2 - rootTop)
    })
    const split = gaps.filter((point) => point - start <= MAX_SECTION_HEIGHT && point - start >= 400)
      .sort((a, b) => b - a)[0]
    if (!split) throw new Error('Could not find a safe PDF page break')
    return [{ start, end: split }, { start: split, end }]
  })

  const pages: Range[] = []
  for (const section of sections) {
    const previous = pages[pages.length - 1]
    if (previous && section.end - previous.start <= PACKED_PAGE_HEIGHT) previous.end = section.end
    else pages.push({ ...section })
  }
  if (!pages.length) throw new Error('No export sections found')
  pages[pages.length - 1].end = Math.ceil(root.scrollHeight)
  return pages
}

async function exportResourcePdf(filename: string, paperSize: PaperSize) {
  const iframe = document.createElement('iframe')
  iframe.setAttribute('aria-hidden', 'true')
  iframe.tabIndex = -1
  Object.assign(iframe.style, {
    position: 'fixed', left: '-10000px', top: '0', width: `${EXPORT_WIDTH}px`,
    height: '900px', border: '0', pointerEvents: 'none',
  })

  try {
    const loaded = new Promise<void>((resolve, reject) => {
      iframe.onload = () => resolve()
      iframe.onerror = () => reject(new Error('Could not load the page for PDF export'))
    })
    iframe.src = window.location.href
    document.body.appendChild(iframe)
    await loaded

    const doc = iframe.contentDocument
    const root = doc?.querySelector<HTMLElement>('.artifact-page')
    if (!doc || !root) throw new Error('Could not find the resource page')
    if (root.classList.contains('artifact-problem-tree')) await rasterizeProblemTree(doc, root)
    if (paperSize === 'long-bond') root.classList.add('resource-pdf-long-bond')
    const exportStyles = doc.createElement('style')
    exportStyles.textContent = `
      .resource-export-actions { display: none !important; }
      .artifact-page > section { border-top: 0 !important; }
      .artifact-vpc > section.stats { display: none !important; }
      .artifact-problem-tree .tree-stage img.scene {
        display: block;
        width: 100%;
        height: auto;
      }
      .resource-pdf-long-bond.artifact-problem-tree > section:first-of-type {
        padding: 16px 0 !important;
      }
      .resource-pdf-long-bond.artifact-problem-tree .stage-scroll { margin-top: 16px !important; }
      .resource-pdf-long-bond.artifact-problem-tree .tree-stage {
        height: 700px !important;
      }
      .resource-pdf-long-bond.artifact-problem-tree .tree-stage img.scene {
        height: 100% !important;
      }
      .resource-pdf-long-bond.artifact-problem-tree .treecap { margin-top: 10px !important; }
      .resource-pdf-long-bond.artifact-problem-tree > section:nth-of-type(2) {
        padding: 24px 0 !important;
      }
      .resource-pdf-long-bond.artifact-problem-tree .response-card { margin-top: 24px !important; }
      .resource-pdf-long-bond.artifact-problem-tree > section.stats {
        background: linear-gradient(to right,
          #fffdf5 0 36px, #000 36px calc(100% - 36px),
          #fffdf5 calc(100% - 36px)) !important;
      }
      .resource-pdf-long-bond.artifact-problem-tree > section.stats .wrap {
        padding-left: 72px !important;
        padding-right: 72px !important;
      }
      .resource-pdf-long-bond.artifact-empathy-journey-map > section:first-of-type {
        padding-top: 24px !important;
        padding-bottom: 24px !important;
      }
      .resource-pdf-long-bond.artifact-empathy-journey-map .user-center { margin-top: 16px !important; }
      .resource-pdf-long-bond.artifact-empathy-journey-map .empathy-map {
        max-width: 100% !important;
        margin-top: 20px !important;
      }
      .resource-pdf-long-bond.artifact-empathy-journey-map .empathy-map .quad {
        min-height: 270px !important;
      }
      .resource-pdf-long-bond.artifact-empathy-journey-map > section:nth-of-type(2) {
        padding-top: 24px !important;
        padding-bottom: 24px !important;
      }
      .resource-pdf-long-bond.artifact-empathy-journey-map .steps { margin-top: 24px !important; }
      .resource-pdf-long-bond.artifact-empathy-journey-map .step {
        padding: 16px 15px 14px !important;
        gap: 8px !important;
      }
      .resource-pdf-long-bond.artifact-empathy-journey-map .step .desc { min-height: 64px !important; }
      .resource-pdf-long-bond.artifact-empathy-journey-map .step .quote { min-height: 48px !important; }
      .resource-pdf-long-bond.artifact-empathy-journey-map .step .meta { min-height: 40px !important; }
      .resource-pdf-long-bond.artifact-empathy-journey-map .curve { margin-top: 24px !important; }
      .resource-pdf-long-bond.artifact-empathy-journey-map > section.stats {
        background: linear-gradient(to right,
          #fffdf5 0 36px, #000 36px calc(100% - 36px),
          #fffdf5 calc(100% - 36px)) !important;
        padding-top: 0 !important;
        padding-bottom: 0 !important;
      }
      .resource-pdf-long-bond.artifact-empathy-journey-map > section.stats .wrap {
        padding-left: 72px !important;
        padding-right: 72px !important;
      }
      .artifact-empathy-journey-map .tp-badges {
        flex-wrap: nowrap !important;
        gap: 5px !important;
      }
      .artifact-empathy-journey-map .tp-badges .badge {
        flex: 1 1 0 !important;
        min-width: 0 !important;
        justify-content: center !important;
        padding: 4px 7px !important;
        font-size: 9.5px !important;
        letter-spacing: .03em !important;
        white-space: nowrap !important;
      }
      .resource-pdf-long-bond.artifact-bmc > section:first-of-type { padding: 16px 0 !important; }
      .resource-pdf-long-bond.artifact-bmc .bmc {
        margin-top: 16px !important;
        grid-template-rows: repeat(3, minmax(105px, auto)) auto;
        gap: 8px !important;
      }
      .resource-pdf-long-bond.artifact-bmc .canvas-cap { margin-top: 8px !important; }
      .resource-pdf-long-bond.artifact-bmc .blk { padding: 10px !important; }
      .resource-pdf-long-bond.artifact-bmc .blk-head {
        padding-bottom: 6px !important;
        margin-bottom: 6px !important;
      }
      .resource-pdf-long-bond.artifact-bmc .blk ul { gap: 5px !important; }
      .resource-pdf-long-bond.artifact-bmc .blk--offer li { padding: 5px 7px !important; }
      .resource-pdf-long-bond.artifact-bmc .mini { padding: 6px 8px !important; }
      .resource-pdf-long-bond.artifact-bmc .blk-grid { gap: 5px !important; }
      .resource-pdf-long-bond.artifact-bmc > section.stats {
        background: linear-gradient(to right,
          #fffdf5 0 36px, #000 36px calc(100% - 36px),
          #fffdf5 calc(100% - 36px)) !important;
      }
      .resource-pdf-long-bond.artifact-bmc > section.stats .wrap {
        padding-left: 72px !important;
        padding-right: 72px !important;
      }
      .resource-pdf-long-bond.artifact-vpc > section:first-of-type { padding: 12px 0 !important; }
      .resource-pdf-long-bond.artifact-vpc .vpc-stage { margin-top: 8px !important; }
      .resource-pdf-long-bond.artifact-vpc .canvas-cap { margin-top: 4px !important; }
      .resource-pdf-long-bond.artifact-vpc .col { gap: 8px !important; }
      .resource-pdf-long-bond.artifact-vpc .band { padding: 10px 14px !important; }
      .resource-pdf-long-bond.artifact-vpc .pie-wrap {
        width: 90% !important;
        align-self: center !important;
      }
      .resource-pdf-long-bond.artifact-vpc .ov li {
        font-size: 9.5px !important;
        line-height: 1.2 !important;
      }
      .resource-pdf-long-bond.artifact-vpc .ov ul { gap: 4px !important; }
      .resource-pdf-long-bond.artifact-vpc .ov .ov-head h4 { font-size: 11px !important; }
      .resource-pdf-long-bond.artifact-comparative-matrix > section:first-of-type {
        padding: 16px 0 !important;
      }
      .resource-pdf-long-bond.artifact-comparative-matrix .keyrow {
        margin-top: 8px !important;
        gap: 8px !important;
      }
      .resource-pdf-long-bond.artifact-comparative-matrix .keylab {
        padding: 4px 10px !important;
        font-size: 10px !important;
      }
      .resource-pdf-long-bond.artifact-comparative-matrix .keychip {
        padding: 4px 7px !important;
        font-size: 12px !important;
      }
      .resource-pdf-long-bond.artifact-comparative-matrix .kv {
        width: 24px !important;
        height: 24px !important;
      }
      .resource-pdf-long-bond.artifact-comparative-matrix .mwrap { margin-top: 10px !important; }
      .resource-pdf-long-bond.artifact-comparative-matrix .matrix { gap: 5px !important; }
      .resource-pdf-long-bond.artifact-comparative-matrix .hcell--corner,
      .resource-pdf-long-bond.artifact-comparative-matrix .prod {
        min-height: 96px !important;
        padding: 10px !important;
      }
      .resource-pdf-long-bond.artifact-comparative-matrix .fcard {
        padding: 6px 8px !important;
        gap: 6px !important;
      }
      .resource-pdf-long-bond.artifact-comparative-matrix .fcard h3 { font-size: 13px !important; }
      .resource-pdf-long-bond.artifact-comparative-matrix .numchip {
        width: 24px !important;
        height: 24px !important;
      }
      .resource-pdf-long-bond.artifact-comparative-matrix .cell--bs { min-height: 48px !important; }
      .resource-pdf-long-bond.artifact-comparative-matrix .m-yes,
      .resource-pdf-long-bond.artifact-comparative-matrix .m-no {
        width: 38px !important;
        height: 38px !important;
      }
      .resource-pdf-long-bond.artifact-comparative-matrix .scorlbl,
      .resource-pdf-long-bond.artifact-comparative-matrix .score {
        min-height: 60px !important;
        padding: 8px 10px !important;
      }
      .resource-pdf-long-bond.artifact-comparative-matrix .scope {
        margin-top: 10px !important;
        padding: 6px 14px !important;
      }
      .resource-pdf-long-bond.artifact-comparative-matrix > section.stats {
        background: linear-gradient(to right,
          #fffdf5 0 36px, #000 36px calc(100% - 36px),
          #fffdf5 calc(100% - 36px)) !important;
      }
      .resource-pdf-long-bond.artifact-comparative-matrix > section.stats .wrap {
        padding-left: 72px !important;
        padding-right: 72px !important;
      }
    `
    doc.head.appendChild(exportStyles)
    await doc.fonts.ready
    await Promise.all(Array.from(root.querySelectorAll('img')).map((image) => {
      return image.decode().catch(() => {})
    }))

    const ranges = pageRanges(root, paperSize)
    const [{ toCanvas }, { PDFDocument, PageSizes, rgb }] = await Promise.all([
      import('html-to-image'), import('pdf-lib'),
    ])
    const canvas = await toCanvas(root, {
      width: EXPORT_WIDTH,
      height: Math.ceil(root.scrollHeight),
      pixelRatio: CAPTURE_SCALE,
      backgroundColor: '#FFFDF5',
      filter: (node) => !('classList' in node &&
        (node as Element).classList.contains('resource-export-actions')),
    })

    const pdf = await PDFDocument.create()
    const [pageWidth, pageHeight] = paperSize === 'long-bond'
      ? [13 * 72, 8.5 * 72]
      : [PageSizes.A3[1], PageSizes.A3[0]]
    const sourceScale = canvas.width / EXPORT_WIDTH
    for (const range of ranges) {
      const slice = document.createElement('canvas')
      slice.width = canvas.width
      // Avoid capturing the next section's antialiased edge at a page break.
      slice.height = Math.max(1, Math.round((range.end - range.start - 3) * sourceScale))
      const context = slice.getContext('2d')
      if (!context) throw new Error('Could not render the PDF page')
      context.fillStyle = '#FFFDF5'
      context.fillRect(0, 0, slice.width, slice.height)
      context.drawImage(canvas, 0, range.start * sourceScale, canvas.width, slice.height,
        0, 0, slice.width, slice.height)
      const png = await new Promise<Blob>((resolve, reject) => slice.toBlob(
        (blob) => blob ? resolve(blob) : reject(new Error('Could not capture the PDF page')), 'image/png',
      ))
      const image = await pdf.embedPng(await png.arrayBuffer())
      const scale = Math.min((pageWidth - PAGE_MARGIN * 2) / image.width,
        (pageHeight - PAGE_MARGIN * 2) / image.height)
      const width = image.width * scale
      const height = image.height * scale
      const page = pdf.addPage([pageWidth, pageHeight])
      page.drawRectangle({ x: 0, y: 0, width: pageWidth, height: pageHeight,
        color: rgb(1, 253 / 255, 245 / 255) })
      page.drawImage(image, { x: (pageWidth - width) / 2, y: (pageHeight - height) / 2,
        width, height })
    }

    const bytes = await pdf.save()
    const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }))
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  } finally {
    iframe.remove()
  }
}

export function ResourcePdfExport({ filename }: { filename: string }) {
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState(false)
  const [paperSize, setPaperSize] = useState<PaperSize>('a3')

  const handleExport = async () => {
    if (exporting) return
    setExporting(true)
    setError(false)
    try {
      await exportResourcePdf(filename, paperSize)
    } catch (reason) {
      console.error('Resource PDF export failed', reason)
      setError(true)
    } finally {
      setExporting(false)
    }
  }

  return <div className="resource-export-actions">
    <button className="resource-export-button" type="button" onClick={handleExport} disabled={exporting}>
      <ArrowRight size={20} strokeWidth={2.5} aria-hidden="true" />
      {exporting ? 'Exporting PDF…' : 'Export PDF'}
    </button>
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <button className="resource-export-size" type="button" disabled={exporting}
          aria-label={`PDF paper size: ${paperSize === 'a3' ? 'A3 landscape' : 'Long bond landscape'}`}>
          <span className="resource-export-size-text">{paperSize === 'a3' ? 'A3 landscape' : 'Long bond landscape'}</span>
          <ChevronDown size={18} strokeWidth={2.5} aria-hidden="true" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content className="resource-export-menu" align="start" sideOffset={10}>
          <DropdownMenu.Label className="resource-export-menu-label">Choose paper size</DropdownMenu.Label>
          <DropdownMenu.RadioGroup value={paperSize} onValueChange={(value) => setPaperSize(value as PaperSize)}>
            <DropdownMenu.RadioItem className="resource-export-option" value="a3">
              <span className="resource-export-option-copy"><strong>A3 landscape</strong><small>420 × 297 mm</small></span>
              <DropdownMenu.ItemIndicator><Check size={20} strokeWidth={3} aria-hidden="true" /></DropdownMenu.ItemIndicator>
            </DropdownMenu.RadioItem>
            <DropdownMenu.RadioItem className="resource-export-option" value="long-bond">
              <span className="resource-export-option-copy"><strong>Long bond landscape</strong><small>13 × 8.5 inches</small></span>
              <DropdownMenu.ItemIndicator><Check size={20} strokeWidth={3} aria-hidden="true" /></DropdownMenu.ItemIndicator>
            </DropdownMenu.RadioItem>
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
    {error && <p className="resource-export-error" role="alert">Couldn&apos;t export the PDF. Please try again.</p>}
  </div>
}
