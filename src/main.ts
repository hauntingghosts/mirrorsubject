import { prepareWithSegments, layoutNextLine, type LayoutCursor, type PreparedTextWithSegments } from '@chenglou/pretext'
import { carveTextLineSlots, getRectIntervalsForBand, type Rect } from './wrap-geometry.ts'
import { ESSAY } from './essay.ts'

const BODY_FONT_FAMILY = '"Iowan Old Style", "Palatino Linotype", "Book Antiqua", Palatino, serif'
const BODY_FONT = `20px ${BODY_FONT_FAMILY}`
const BODY_LINE_HEIGHT = 32
const PARA_GAP = 24
const SECTION_BREAK_HEIGHT = 88
const IMAGE_HEIGHT = 220
const SUBTITLE_FONT = `13px "Helvetica Neue", Helvetica, Arial, sans-serif`
const SUBTITLE_LINE_HEIGHT = 20

const MAX_COLUMN_WIDTH = 660
const PAGE_TOP = 100
const PAGE_BOTTOM_PAD = 120

type LineKind = 'body' | 'muted' | 'title' | 'subtitle'

type PositionedLine = {
  x: number
  y: number
  text: string
  kind: LineKind
  font: string
  lineHeight: number
}

type PositionedImage = {
  x: number
  y: number
  width: number
  height: number
  caption: string
}

type ObstacleEl = { rect: Rect }

type PageState = {
  lines: PositionedLine[]
  images: PositionedImage[]
  obstacles: ObstacleEl[]
  totalHeight: number
}

const prepareCache = new Map<string, PreparedTextWithSegments>()
function cached(text: string, font: string): PreparedTextWithSegments {
  const key = `${font}::${text}`
  let p = prepareCache.get(key)
  if (p === undefined) {
    p = prepareWithSegments(text, font)
    prepareCache.set(key, p)
  }
  return p
}

function layoutParagraph(
  text: string,
  font: string,
  lineHeight: number,
  startY: number,
  colLeft: number,
  colRight: number,
  obstacles: Rect[],
  kind: LineKind,
): { lines: PositionedLine[]; endY: number } {
  const prepared = cached(text, font)
  let cursor: LayoutCursor = { segmentIndex: 0, graphemeIndex: 0 }
  const lines: PositionedLine[] = []
  let lineTop = startY

  while (true) {
    const bandTop = lineTop
    const bandBottom = lineTop + lineHeight
    const blocked = getRectIntervalsForBand(obstacles, bandTop, bandBottom, 16, 8)
    const slots = carveTextLineSlots({ left: colLeft, right: colRight }, blocked)

    if (slots.length === 0) {
      lineTop += lineHeight
      continue
    }

    let slot = slots[0]!
    for (let i = 1; i < slots.length; i++) {
      const c = slots[i]!
      const cw = c.right - c.left
      const bw = slot.right - slot.left
      if (cw > bw || (cw === bw && c.left < slot.left)) slot = c
    }

    const line = layoutNextLine(prepared, cursor, slot.right - slot.left)
    if (line === null) break

    lines.push({ x: Math.round(slot.left), y: Math.round(lineTop), text: line.text, kind, font, lineHeight })
    cursor = line.end
    lineTop += lineHeight
  }

  return { lines, endY: lineTop }
}

function titleFontSize(colWidth: number): number {
  return Math.round(Math.max(36, Math.min(64, colWidth * 0.088)))
}

function computeLayout(pageWidth: number): PageState {
  const colWidth = Math.min(MAX_COLUMN_WIDTH, pageWidth - 80)
  const colLeft = Math.round((pageWidth - colWidth) / 2)
  const colRight = colLeft + colWidth

  const lines: PositionedLine[] = []
  const images: PositionedImage[] = []

  let y = PAGE_TOP
  let titleEndY = PAGE_TOP

  // Two decorative obstacles anchored below the title block.
  // We estimate title height before we start to place them, then
  // re-run layout with them active for the body paragraphs.
  // Obstacle rects are in absolute page coordinates.
  const obs1W = Math.round(colWidth * 0.22)
  const obs1H = Math.round(obs1W * 0.9)
  const obs2W = Math.round(colWidth * 0.18)
  const obs2H = Math.round(obs2W * 1.3)

  // ── pass 1: title + subtitle to find titleEndY ──────────────────────────
  for (const seg of ESSAY) {
    if (seg.kind === 'title') {
      const size = titleFontSize(colWidth)
      const font = `700 ${size}px ${BODY_FONT_FAMILY}`
      const lh = Math.round(size * 1.1)
      const result = layoutParagraph(seg.text, font, lh, y, colLeft, colRight, [], 'title')
      y = result.endY + 28
      continue
    }
    if (seg.kind === 'subtitle') {
      const result = layoutParagraph(seg.text, SUBTITLE_FONT, SUBTITLE_LINE_HEIGHT, y, colLeft, colRight, [], 'subtitle')
      y = result.endY + 56
      titleEndY = y
      break
    }
  }

  // ── obstacle placement ───────────────────────────────────────────────────
  const obs1Y = titleEndY + Math.round(colWidth * 1.85)
  const obs2Y = obs1Y + Math.round(colWidth * 2.3)

  const obstacles: ObstacleEl[] = [
    { rect: { x: colRight - obs1W, y: obs1Y, width: obs1W, height: obs1H } },
    { rect: { x: colLeft, y: obs2Y, width: obs2W, height: obs2H } },
  ]
  const obstacleRects = obstacles.map(o => o.rect)

  // ── pass 2: full layout with obstacles active ────────────────────────────
  y = PAGE_TOP

  for (const seg of ESSAY) {
    if (seg.kind === 'title') {
      const size = titleFontSize(colWidth)
      const font = `700 ${size}px ${BODY_FONT_FAMILY}`
      const lh = Math.round(size * 1.1)
      const result = layoutParagraph(seg.text, font, lh, y, colLeft, colRight, [], 'title')
      lines.push(...result.lines)
      y = result.endY + 28
      continue
    }

    if (seg.kind === 'subtitle') {
      const result = layoutParagraph(seg.text, SUBTITLE_FONT, SUBTITLE_LINE_HEIGHT, y, colLeft, colRight, [], 'subtitle')
      lines.push(...result.lines)
      y = result.endY + 56
      continue
    }

    if (seg.kind === 'section-break') {
      y += SECTION_BREAK_HEIGHT
      continue
    }

    if (seg.kind === 'image') {
      const imgW = Math.min(colWidth, 460)
      images.push({
        x: Math.round(colLeft + (colWidth - imgW) / 2),
        y,
        width: imgW,
        height: IMAGE_HEIGHT,
        caption: seg.caption,
      })
      y += IMAGE_HEIGHT + PARA_GAP * 2
      continue
    }

    if (seg.kind === 'paragraph') {
      const kind: LineKind = seg.muted ? 'muted' : 'body'
      const result = layoutParagraph(seg.text, BODY_FONT, BODY_LINE_HEIGHT, y, colLeft, colRight, obstacleRects, kind)
      lines.push(...result.lines)
      y = result.endY + PARA_GAP
    }
  }

  return { lines, images, obstacles, totalHeight: y + PAGE_BOTTOM_PAD }
}

// ─── DOM pool ─────────────────────────────────────────────────────────────────

const stage = document.getElementById('stage')!

const linePool: HTMLSpanElement[] = []
function syncLinePool(count: number): void {
  while (linePool.length < count) {
    const el = document.createElement('span')
    el.className = 'line'
    stage.appendChild(el)
    linePool.push(el)
  }
  for (let i = count; i < linePool.length; i++) linePool[i]!.style.display = 'none'
}

const imagePool: HTMLDivElement[] = []
function syncImagePool(count: number): void {
  while (imagePool.length < count) {
    const el = document.createElement('div')
    el.className = 'image-block'
    const cap = document.createElement('span')
    cap.className = 'image-caption'
    el.appendChild(cap)
    stage.appendChild(el)
    imagePool.push(el)
  }
  for (let i = count; i < imagePool.length; i++) imagePool[i]!.style.display = 'none'
}

const obstaclePool: HTMLDivElement[] = []
function syncObstaclePool(count: number): void {
  while (obstaclePool.length < count) {
    const el = document.createElement('div')
    el.className = 'obstacle'
    stage.appendChild(el)
    obstaclePool.push(el)
  }
  for (let i = count; i < obstaclePool.length; i++) obstaclePool[i]!.style.display = 'none'
}

function commitLayout(state: PageState): void {
  stage.style.height = `${state.totalHeight}px`

  syncLinePool(state.lines.length)
  for (let i = 0; i < state.lines.length; i++) {
    const line = state.lines[i]!
    const el = linePool[i]!
    el.style.display = ''
    el.textContent = line.text
    el.style.left = `${line.x}px`
    el.style.top = `${line.y}px`
    el.style.font = line.font
    el.style.lineHeight = `${line.lineHeight}px`
    el.className = `line line--${line.kind}`
  }

  syncImagePool(state.images.length)
  for (let i = 0; i < state.images.length; i++) {
    const img = state.images[i]!
    const el = imagePool[i]!
    el.style.display = ''
    el.style.left = `${img.x}px`
    el.style.top = `${img.y}px`
    el.style.width = `${img.width}px`
    el.style.height = `${img.height}px`
    ;(el.querySelector('.image-caption') as HTMLElement).textContent = img.caption
  }

  syncObstaclePool(state.obstacles.length)
  for (let i = 0; i < state.obstacles.length; i++) {
    const obs = state.obstacles[i]!
    const el = obstaclePool[i]!
    el.style.display = ''
    el.style.left = `${obs.rect.x}px`
    el.style.top = `${obs.rect.y}px`
    el.style.width = `${obs.rect.width}px`
    el.style.height = `${obs.rect.height}px`
  }
}

// ─── Render loop ──────────────────────────────────────────────────────────────

let scheduled = false
function render(): void {
  const state = computeLayout(document.documentElement.clientWidth)
  commitLayout(state)
}

function scheduleRender(): void {
  if (scheduled) return
  scheduled = true
  requestAnimationFrame(() => {
    scheduled = false
    render()
  })
}

await document.fonts.ready
window.addEventListener('resize', scheduleRender)
render()
