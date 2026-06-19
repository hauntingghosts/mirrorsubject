import { prepareWithSegments, layoutNextLine, type PreparedTextWithSegments, type LayoutCursor } from '@chenglou/pretext'
import { carveTextLineSlots, getRectIntervalsForBand, type Rect } from './wrap-geometry.ts'
import { ESSAY_SECTIONS, MARGIN_PHOTOS, type MarginPhotoAnnotation } from './essay.ts'

// ─── Constants ────────────────────────────────────────────────────────────────

const BODY_FONT_FAMILY = '"Iowan Old Style", "Palatino Linotype", "Book Antiqua", Palatino, serif'
const BODY_FONT = `20px ${BODY_FONT_FAMILY}`
const BODY_LINE_HEIGHT = 34
const PARA_GAP = 24
const SECTION_BREAK_HEIGHT = 88
const IMAGE_HEIGHT = 220
const PAGE_TOP_PAD = 120
const PAGE_BOTTOM_PAD = 160

const SUBTITLE_FONT = `13px "Helvetica Neue", Helvetica, Arial, sans-serif`
const SUBTITLE_LINE_HEIGHT = 20
const BYLINE_FONT = `12px "Helvetica Neue", Helvetica, Arial, sans-serif`
const BYLINE_LINE_HEIGHT = 20

const SHORT_LINE_RATIO = 0.6
const HUGE_BADNESS = 1e8
const INFEASIBLE_SPACE_RATIO = 0.4

// Measured after fonts.ready — see bottom of file
let NORMAL_SPACE_WIDTH = 5.6

// ─── Types ────────────────────────────────────────────────────────────────────

type LineKind = 'body' | 'muted' | 'title' | 'subtitle' | 'byline'

type PositionedLine = {
  x: number
  y: number
  text: string
  kind: LineKind
  font: string
  lineHeight: number
  wordSpacing: number
}

type PositionedImage = {
  x: number
  y: number
  width: number
  height: number
  caption: string
  captionParts?: string[]
  url?: string
  alt?: string
  aspectRatio?: number
}

type SectionOffset = { id: string; label: string; y: number }

type ResolvedMarginPhoto = {
  triggerY: number
  colRight: number
  visible: boolean
  annotation: MarginPhotoAnnotation
}

type LayoutState = {
  lines: PositionedLine[]
  images: PositionedImage[]
  totalHeight: number
  bodyStartY: number
  sectionOffsets: SectionOffset[]
  marginPhotos: ResolvedMarginPhoto[]
}

// ─── Legacy multi-column types (pocketed) ────────────────────────────────────

type ObstacleEl = { rect: Rect; draggable: boolean }

type PageState = {
  lines: PositionedLine[]
  images: PositionedImage[]
  obstacles: ObstacleEl[]
  totalHeight: number
  numPages: number
  pageHeight: number
}

// ─── Draggable obstacle state (used by pocketed multi-column layout) ──────────

const drag = { active: false, startPageX: 0, startPageY: 0, startDX: 0, startDY: 0, dx: 0, dy: 0 }

// ─── Prepare cache ────────────────────────────────────────────────────────────

const prepareCache = new Map<string, PreparedTextWithSegments>()
function cached(text: string, font: string): PreparedTextWithSegments {
  const key = `${font}::${text}`
  let p = prepareCache.get(key)
  if (p === undefined) { p = prepareWithSegments(text, font); prepareCache.set(key, p) }
  return p
}

// ─── Greedy layout (title, subtitle, byline) ──────────────────────────────────

function layoutGreedy(
  text: string,
  font: string,
  lineHeight: number,
  startY: number,
  colX: number,
  colW: number,
  kind: LineKind,
): { lines: PositionedLine[]; endY: number } {
  const prepared = cached(text, font)
  let cursor: LayoutCursor = { segmentIndex: 0, graphemeIndex: 0 }
  const lines: PositionedLine[] = []
  let y = startY
  while (true) {
    const line = layoutNextLine(prepared, cursor, colW)
    if (line === null) break
    lines.push({ x: colX, y, text: line.text, kind, font, lineHeight, wordSpacing: 0 })
    cursor = line.end
    y += lineHeight
  }
  return { lines, endY: y }
}

// ─── KP justification (body paragraphs) ──────────────────────────────────────

function isSpace(s: string): boolean {
  return s.trim().length === 0
}

function kpBadness(wordWidth: number, spaceCount: number, colW: number): number {
  if (spaceCount <= 0) {
    const slack = colW - wordWidth
    return slack < 0 ? HUGE_BADNESS : slack * slack * 10
  }
  const justifiedSpace = (colW - wordWidth) / spaceCount
  if (justifiedSpace < 0) return HUGE_BADNESS
  if (justifiedSpace < NORMAL_SPACE_WIDTH * INFEASIBLE_SPACE_RATIO) return HUGE_BADNESS
  const ratio = (justifiedSpace - NORMAL_SPACE_WIDTH) / NORMAL_SPACE_WIDTH
  const abs = Math.abs(ratio)
  return abs * abs * abs * 1000
}

function lineWordsAndSpaces(
  segments: readonly string[],
  widths: readonly number[],
  fromSeg: number,
  toSeg: number,
): { wordWidth: number; spaceCount: number } {
  let wordWidth = 0, spaceCount = 0
  for (let si = fromSeg; si < toSeg; si++) {
    if (isSpace(segments[si]!)) { spaceCount++; continue }
    wordWidth += widths[si]!
  }
  if (toSeg > fromSeg && isSpace(segments[toSeg - 1]!)) spaceCount--
  return { wordWidth, spaceCount }
}

function layoutParagraphKP(
  prepared: PreparedTextWithSegments,
  colX: number,
  colW: number,
  startY: number,
  kind: LineKind,
): { lines: PositionedLine[]; endY: number } {
  const segments = prepared.segments
  // widths is on the internal PreparedCore type, accessible structurally
  const widths = (prepared as PreparedTextWithSegments & { widths: number[] }).widths
  const n = segments.length

  if (n === 0) return { lines: [], endY: startY }

  // Build break candidates: segment indices where a new line may start
  const cands: number[] = [0]
  for (let si = 0; si < n; si++) {
    if (isSpace(segments[si]!) && si + 1 < n) cands.push(si + 1)
  }
  cands.push(n)
  const m = cands.length

  // DP: minimize total badness across break choices
  const dp: number[] = new Array(m).fill(Infinity)
  const prev: number[] = new Array(m).fill(-1)
  dp[0] = 0

  for (let to = 1; to < m; to++) {
    const isLast = cands[to] === n
    for (let from = to - 1; from >= 0; from--) {
      if (dp[from] === Infinity) continue
      const fromSeg = cands[from]!
      const toSeg = cands[to]!
      const { wordWidth, spaceCount } = lineWordsAndSpaces(segments, widths, fromSeg, toSeg)
      const naturalWidth = wordWidth + spaceCount * NORMAL_SPACE_WIDTH
      if (naturalWidth > colW * 2) break
      const bad = isLast ? (wordWidth + spaceCount * NORMAL_SPACE_WIDTH > colW ? HUGE_BADNESS : 0) : kpBadness(wordWidth, spaceCount, colW)
      const total = dp[from]! + bad
      if (total < dp[to]!) { dp[to] = total; prev[to] = from }
    }
  }

  // Fallback to greedy if KP couldn't find a valid solution
  if (dp[m - 1] === Infinity) {
    let cursor: LayoutCursor = { segmentIndex: 0, graphemeIndex: 0 }
    const lines: PositionedLine[] = []
    let y = startY
    while (true) {
      const line = layoutNextLine(prepared, cursor, colW)
      if (line === null) break
      const trimmed = line.text.trimEnd()
      let sc = 0
      for (let i = 0; i < trimmed.length; i++) if (trimmed[i] === ' ') sc++
      const ws = sc > 0 && line.width >= colW * SHORT_LINE_RATIO ? (colW - line.width) / sc : 0
      lines.push({ x: colX, y, text: line.text, kind, font: BODY_FONT, lineHeight: BODY_LINE_HEIGHT, wordSpacing: ws })
      cursor = line.end
      y += BODY_LINE_HEIGHT
    }
    if (lines.length > 0) lines[lines.length - 1]!.wordSpacing = 0
    return { lines, endY: y }
  }

  // Backtrack to collect break indices
  const breakPts: number[] = []
  let curr = m - 1
  while (curr > 0) {
    if (prev[curr] === -1) { curr--; continue }
    breakPts.push(curr)
    curr = prev[curr]!
  }
  breakPts.reverse()

  // Reconstruct lines
  const lines: PositionedLine[] = []
  let from = 0
  let y = startY
  for (let i = 0; i < breakPts.length; i++) {
    const to = breakPts[i]!
    const fromSeg = cands[from]!
    const toSeg = cands[to]!
    const isLast = cands[to] === n

    let text = ''
    for (let si = fromSeg; si < toSeg; si++) text += segments[si]
    text = text.trimEnd()

    const { wordWidth, spaceCount } = lineWordsAndSpaces(segments, widths, fromSeg, toSeg)
    let wordSpacing = 0
    if (!isLast && spaceCount > 0) {
      const naturalWidth = wordWidth + spaceCount * NORMAL_SPACE_WIDTH
      if (naturalWidth >= colW * SHORT_LINE_RATIO) {
        wordSpacing = (colW - wordWidth) / spaceCount - NORMAL_SPACE_WIDTH
      }
    }

    lines.push({ x: colX, y, text, kind, font: BODY_FONT, lineHeight: BODY_LINE_HEIGHT, wordSpacing })
    y += BODY_LINE_HEIGHT
    from = to
  }

  return { lines, endY: y }
}

// ─── Single-column layout ─────────────────────────────────────────────────────

function computeLayout(pageWidth: number): LayoutState {
  const colW = Math.min(640, pageWidth - 96)
  const colX = Math.round((pageWidth - colW) / 2)

  const lines: PositionedLine[] = []
  const images: PositionedImage[] = []
  let y = PAGE_TOP_PAD
  let bodyStartY = -1
  const sectionOffsets: SectionOffset[] = []
  let sectionIdx = 0

  const ESSAY = ESSAY_SECTIONS.flatMap((s, i) =>
    i === 0 ? s.segments : [{ kind: 'section-break' as const }, ...s.segments]
  )

  for (const seg of ESSAY) {
    if (seg.kind === 'title') {
      const sz = Math.min(52, Math.round(colW * 0.085))
      const font = `700 ${sz}px ${BODY_FONT_FAMILY}`
      const lh = Math.round(sz * 1.1)
      const result = layoutGreedy(seg.text, font, lh, y, colX, colW, 'title')
      lines.push(...result.lines)
      y = result.endY
    } else if (seg.kind === 'subtitle') {
      y += 16
      const result = layoutGreedy(seg.text, SUBTITLE_FONT, SUBTITLE_LINE_HEIGHT, y, colX, colW, 'subtitle')
      lines.push(...result.lines)
      y = result.endY
    } else if (seg.kind === 'byline') {
      y += 8
      const result = layoutGreedy(seg.text, BYLINE_FONT, BYLINE_LINE_HEIGHT, y, colX, colW, 'byline')
      lines.push(...result.lines)
      y = result.endY + 64
    } else if (seg.kind === 'section-break') {
      sectionIdx++
      y += SECTION_BREAK_HEIGHT
      if (sectionIdx < ESSAY_SECTIONS.length) {
        sectionOffsets.push({ id: ESSAY_SECTIONS[sectionIdx]!.id, label: ESSAY_SECTIONS[sectionIdx]!.label, y })
      }
    } else if (seg.kind === 'image') {
      const imgH = seg.aspectRatio ? Math.round(colW * seg.aspectRatio) : IMAGE_HEIGHT
      images.push({ x: colX, y, width: colW, height: imgH, caption: seg.caption, captionParts: seg.captionParts, url: seg.url, alt: seg.alt, aspectRatio: seg.aspectRatio })
      y += imgH + PARA_GAP
    } else if (seg.kind === 'paragraph') {
      if (bodyStartY === -1) {
        bodyStartY = y
        sectionOffsets.unshift({ id: ESSAY_SECTIONS[0]!.id, label: ESSAY_SECTIONS[0]!.label, y })
      }
      const kind: LineKind = seg.muted ? 'muted' : 'body'
      const prepared = cached(seg.text, BODY_FONT)
      const result = layoutParagraphKP(prepared, colX, colW, y, kind)
      lines.push(...result.lines)
      y = result.endY + PARA_GAP
    }
  }

  const colRight = colX + colW
  const rightMargin = (pageWidth - colW) / 2
  const marginPhotos: ResolvedMarginPhoto[] = MARGIN_PHOTOS.flatMap(anno => {
    const triggerLine = lines.find(l => l.text.startsWith(anno.triggerText))
    if (!triggerLine) return []
    const visible = anno.side === 'right' && rightMargin >= anno.width + 32
    return [{ triggerY: triggerLine.y, colRight, visible, annotation: anno }]
  })

  return {
    lines,
    images,
    totalHeight: y + PAGE_BOTTOM_PAD,
    bodyStartY: bodyStartY === -1 ? PAGE_TOP_PAD : bodyStartY,
    sectionOffsets,
    marginPhotos,
  }
}

// ─── Pocketed multi-column layout (preserved, not active) ─────────────────────

type FillResult = { lines: PositionedLine[]; endCursor: LayoutCursor; endAbsY: number; exhausted: boolean }

function fillColumn(
  prepared: PreparedTextWithSegments,
  cursor: LayoutCursor,
  colX: number,
  colW: number,
  startAbsY: number,
  maxAbsY: number,
  obstacles: Rect[],
  kind: LineKind,
  lh: number,
): FillResult {
  const lines: PositionedLine[] = []
  let absY = startAbsY
  const font = `20px ${BODY_FONT_FAMILY}`
  while (absY + lh <= maxAbsY) {
    const blocked = getRectIntervalsForBand(obstacles, absY, absY + lh, 16, 8)
    const slots = carveTextLineSlots({ left: colX, right: colX + colW }, blocked)
    if (slots.length === 0) { absY += lh; continue }
    let slot = slots[0]!
    for (let i = 1; i < slots.length; i++) { const c = slots[i]!; if (c.right - c.left > slot.right - slot.left) slot = c }
    const sw = slot.right - slot.left
    const line = layoutNextLine(prepared, cursor, sw)
    if (line === null) return { lines, endCursor: cursor, endAbsY: absY, exhausted: true }
    const trimmed = line.text.trimEnd()
    let sc = 0; for (let i = 0; i < trimmed.length; i++) if (trimmed[i] === ' ') sc++
    const ws = sc > 0 && line.width >= sw * SHORT_LINE_RATIO ? (sw - line.width) / sc : 0
    lines.push({ x: Math.round(slot.left), y: Math.round(absY), text: line.text, kind, font, lineHeight: lh, wordSpacing: ws })
    cursor = line.end; absY += lh
  }
  return { lines, endCursor: cursor, endAbsY: absY, exhausted: false }
}

// @ts-expect-error — pocketed for future use
function computeMultiColumnLayout(pageWidth: number, pageHeight: number): PageState {
  const GUTTER = pageWidth < 760 ? 20 : 48
  const COL_GAP = pageWidth < 760 ? 20 : 40
  const columnCount = pageWidth > 1000 ? 3 : pageWidth > 640 ? 2 : 1
  const colWidth = Math.floor((pageWidth - GUTTER * 2 - COL_GAP * (columnCount - 1)) / columnCount)
  const contentLeft = Math.round((pageWidth - (columnCount * colWidth + (columnCount - 1) * COL_GAP)) / 2)
  const contentWidth = columnCount * colWidth + (columnCount - 1) * COL_GAP
  const MC_LH = 32
  const BODY_TOP_REST = 64
  const BODY_BOTTOM_PAD = 48

  const lines: PositionedLine[] = []
  const images: PositionedImage[] = []
  const ESSAY_FLAT = ESSAY_SECTIONS.flatMap((s, i) =>
    i === 0 ? s.segments : [{ kind: 'section-break' as const }, ...s.segments]
  )

  const sz = Math.round(Math.max(36, Math.min(80, contentWidth * 0.072)))
  const titleFont = `700 ${sz}px ${BODY_FONT_FAMILY}`
  const titleLH = Math.round(sz * 1.05)
  const titleSeg = ESSAY_FLAT.find(s => s.kind === 'title')!
  const subtitleSeg = ESSAY_FLAT.find(s => s.kind === 'subtitle')!

  const tr = layoutGreedy((titleSeg as { text: string }).text, titleFont, titleLH, 72, contentLeft, contentLeft + contentWidth, 'title')
  lines.push(...tr.lines)
  const sr = layoutGreedy((subtitleSeg as { text: string }).text, SUBTITLE_FONT, SUBTITLE_LINE_HEIGHT, tr.endY + 16, contentLeft, contentLeft + contentWidth, 'subtitle')
  lines.push(...sr.lines)

  const bodyTopPage0 = sr.endY + 40
  const obs0ColX = contentLeft + (columnCount - 1) * (colWidth + COL_GAP)
  const obs0W = Math.round(colWidth * 0.52)
  const obs0H = Math.round(obs0W * 0.8)
  const obs0Rect: Rect = {
    x: obs0ColX + colWidth - obs0W + drag.dx,
    y: bodyTopPage0 + Math.round((pageHeight - bodyTopPage0 - BODY_BOTTOM_PAD) * 0.28) + drag.dy,
    width: obs0W, height: obs0H,
  }

  const colTopAbs = (p: number) => p === 0 ? bodyTopPage0 : p * pageHeight + BODY_TOP_REST
  const colBotAbs = (p: number) => p * pageHeight + pageHeight - BODY_BOTTOM_PAD
  const colXOf = (ci: number) => contentLeft + ci * (colWidth + COL_GAP)

  let pageNum = 0, colIdx = 0, lineAbsY = colTopAbs(0)
  const advanceCol = () => { colIdx++; if (colIdx >= columnCount) { pageNum++; colIdx = 0 } lineAbsY = colTopAbs(pageNum) }
  const ensureSpace = () => { while (lineAbsY + MC_LH > colBotAbs(pageNum)) advanceCol() }

  for (const seg of ESSAY_FLAT) {
    if (seg.kind === 'title' || seg.kind === 'subtitle' || seg.kind === 'byline') continue
    if (seg.kind === 'section-break') { lineAbsY += SECTION_BREAK_HEIGHT; continue }
    if (seg.kind === 'image') {
      ensureSpace()
      while (lineAbsY + IMAGE_HEIGHT > colBotAbs(pageNum)) advanceCol()
      images.push({ x: colXOf(colIdx), y: lineAbsY, width: colWidth, height: IMAGE_HEIGHT, caption: seg.caption })
      lineAbsY += IMAGE_HEIGHT + PARA_GAP; continue
    }
    if (seg.kind === 'paragraph') {
      ensureSpace()
      const kind: LineKind = seg.muted ? 'muted' : 'body'
      const prepared = cached(seg.text, `20px ${BODY_FONT_FAMILY}`)
      let cursor: LayoutCursor = { segmentIndex: 0, graphemeIndex: 0 }
      while (true) {
        ensureSpace()
        const result = fillColumn(prepared, cursor, colXOf(colIdx), colWidth, lineAbsY, colBotAbs(pageNum), [obs0Rect], kind, MC_LH)
        lines.push(...result.lines)
        if (result.exhausted) {
          if (result.lines.length > 0) result.lines[result.lines.length - 1]!.wordSpacing = 0
          lineAbsY = result.endAbsY; break
        }
        cursor = result.endCursor; lineAbsY = result.endAbsY; advanceCol()
      }
      lineAbsY += PARA_GAP
    }
  }

  const numPages = pageNum + 1
  return { lines, images, obstacles: [{ rect: obs0Rect, draggable: true }], totalHeight: numPages * pageHeight, numPages, pageHeight }
}

// ─── DOM pool ─────────────────────────────────────────────────────────────────

const stage = document.getElementById('stage')!

const linePool: HTMLSpanElement[] = []
function syncLinePool(count: number): void {
  while (linePool.length < count) { const el = document.createElement('span'); el.className = 'line'; stage.appendChild(el); linePool.push(el) }
  for (let i = count; i < linePool.length; i++) linePool[i]!.style.display = 'none'
}

const imagePool: HTMLDivElement[] = []
function syncImagePool(count: number): void {
  while (imagePool.length < count) {
    const el = document.createElement('div'); el.className = 'image-block'
    const photo = document.createElement('img'); photo.className = 'image-photo'
    const cap = document.createElement('span'); cap.className = 'image-caption'
    el.appendChild(photo); el.appendChild(cap); stage.appendChild(el); imagePool.push(el)
  }
  for (let i = count; i < imagePool.length; i++) imagePool[i]!.style.display = 'none'
}

const marginPhotoPool: HTMLDivElement[] = []
function syncMarginPhotoPool(count: number): void {
  while (marginPhotoPool.length < count) {
    const el = document.createElement('div')
    el.className = 'margin-photo'
    const img = document.createElement('img')
    img.className = 'margin-photo-img'
    const ph = document.createElement('div')
    ph.className = 'margin-photo-placeholder'
    el.appendChild(img)
    el.appendChild(ph)
    stage.appendChild(el)
    marginPhotoPool.push(el)
  }
  for (let i = count; i < marginPhotoPool.length; i++) marginPhotoPool[i]!.style.display = 'none'
}

function commitMarginPhotos(marginPhotos: ResolvedMarginPhoto[]): void {
  syncMarginPhotoPool(marginPhotos.length)
  for (let i = 0; i < marginPhotos.length; i++) {
    const mp = marginPhotos[i]!
    const el = marginPhotoPool[i]!
    const { annotation, triggerY, colRight, visible } = mp
    el.style.display = visible ? '' : 'none'
    el.style.left = `${colRight + 32}px`
    el.style.top = `${triggerY}px`
    el.style.width = `${annotation.width}px`
    el.style.height = `${Math.round(annotation.width * annotation.aspectRatio)}px`
    const img = el.querySelector('.margin-photo-img') as HTMLImageElement
    const ph = el.querySelector('.margin-photo-placeholder') as HTMLElement
    if (annotation.src) {
      img.src = annotation.src
      img.alt = annotation.alt
      img.style.display = ''
      ph.style.display = 'none'
    } else {
      img.style.display = 'none'
      ph.style.display = ''
      ph.textContent = annotation.alt
    }
  }
}

function updateMarginPhotos(): void {
  if (!currentState) return
  const { marginPhotos } = currentState
  const viewBottom = window.scrollY + window.innerHeight

  for (let i = 0; i < marginPhotos.length; i++) {
    const mp = marginPhotos[i]!
    if (!mp.visible) continue
    const el = marginPhotoPool[i]
    if (!el) continue

    // vpPos: 0 = triggerY at viewport bottom, 1 = triggerY at viewport top
    const vpPos = (viewBottom - mp.triggerY) / window.innerHeight

    let opacity: number
    if (vpPos < 0.30) {
      opacity = 0
    } else if (vpPos < 0.75) {
      opacity = (vpPos - 0.30) / 0.45
    } else if (vpPos < 0.9) {
      opacity = 1
    } else if (vpPos < 1.2) {
      opacity = 1 - (vpPos - 0.9) / 0.3
    } else {
      opacity = 0
    }

    el.style.opacity = String(Math.max(0, Math.min(1, opacity)))
  }
}

function commitLayout(state: LayoutState): void {
  stage.style.height = `${state.totalHeight}px`

  syncLinePool(state.lines.length)
  for (let i = 0; i < state.lines.length; i++) {
    const line = state.lines[i]!; const el = linePool[i]!
    el.style.display = ''
    el.textContent = line.text
    el.style.left = `${line.x}px`; el.style.top = `${line.y}px`
    el.style.font = line.font; el.style.lineHeight = `${line.lineHeight}px`
    el.style.wordSpacing = line.wordSpacing !== 0 ? `${line.wordSpacing.toFixed(3)}px` : ''
    el.className = `line line--${line.kind}`
  }

  syncImagePool(state.images.length)
  for (let i = 0; i < state.images.length; i++) {
    const img = state.images[i]!; const el = imagePool[i]!
    el.style.display = ''; el.style.left = `${img.x}px`; el.style.top = `${img.y}px`
    el.style.width = `${img.width}px`; el.style.height = `${img.height}px`
    const photo = el.querySelector('.image-photo') as HTMLImageElement
    if (img.url) { photo.src = img.url; photo.alt = img.alt ?? ''; photo.style.display = '' }
    else { photo.style.display = 'none' }
    const cap = el.querySelector('.image-caption') as HTMLElement
    if (img.captionParts) {
      cap.innerHTML = img.captionParts.map(p => `<span class="caption-part">${p}</span>`).join('')
    } else {
      cap.textContent = img.caption
    }
  }

  commitMarginPhotos(state.marginPhotos)
}

// ─── Progress indicator ───────────────────────────────────────────────────────

const progressRail = document.getElementById('progress-rail')!
const progressMarks = Array.from(progressRail.querySelectorAll<HTMLElement>('.progress-mark'))

let currentState: LayoutState | null = null

// Click to navigate to section
progressMarks.forEach((mark, i) => {
  mark.addEventListener('click', () => {
    if (!currentState) return
    const offset = currentState.sectionOffsets[i]
    if (offset !== undefined) window.scrollTo({ top: Math.max(0, offset.y - 80), behavior: 'smooth' })
  })
})

function updateProgress(): void {
  if (!currentState) return
  const { sectionOffsets } = currentState
  const sy = window.scrollY

  let activeIdx = 0
  for (let i = 0; i < sectionOffsets.length; i++) {
    if (sy + 80 >= sectionOffsets[i]!.y) activeIdx = i
  }
  for (let i = 0; i < progressMarks.length; i++) {
    progressMarks[i]!.classList.toggle('active', i === activeIdx)
  }
}

window.addEventListener('scroll', () => { updateProgress(); updateMarginPhotos() }, { passive: true })

// ─── Render loop ──────────────────────────────────────────────────────────────

let scheduled = false
function render(): void {
  const state = computeLayout(document.documentElement.clientWidth)
  currentState = state
  commitLayout(state)
  updateProgress()
  updateMarginPhotos()
}
function scheduleRender(): void {
  if (scheduled) return
  scheduled = true
  requestAnimationFrame(() => { scheduled = false; render() })
}

await document.fonts.ready

// Measure normal space width with actual loaded font
const _mc = document.createElement('canvas').getContext('2d')!
_mc.font = BODY_FONT
NORMAL_SPACE_WIDTH = _mc.measureText(' ').width

window.addEventListener('resize', scheduleRender)
render()
