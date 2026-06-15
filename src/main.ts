import { prepareWithSegments, layoutNextLine, type PreparedTextWithSegments } from '@chenglou/pretext'
import { carveTextLineSlots, getRectIntervalsForBand, type Rect } from './wrap-geometry.ts'
import { ESSAY } from './essay.ts'

// ─── Constants ────────────────────────────────────────────────────────────────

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

const HUGE_BADNESS = 1e8
const SHORT_LINE_RATIO = 0.6
const INFEASIBLE_SPACE_RATIO = 0.4

// ─── Measure natural space width once ─────────────────────────────────────────

const normalSpaceWidth = (() => {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  ctx.font = BODY_FONT
  return ctx.measureText(' ').width
})()

// ─── Types ────────────────────────────────────────────────────────────────────

type LineKind = 'body' | 'muted' | 'title' | 'subtitle'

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
}

type ObstacleEl = { rect: Rect; draggable: boolean }

type PageState = {
  lines: PositionedLine[]
  images: PositionedImage[]
  obstacles: ObstacleEl[]
  totalHeight: number
}

// ─── Draggable obstacle state ─────────────────────────────────────────────────

const drag = { active: false, startPageX: 0, startPageY: 0, startDX: 0, startDY: 0, dx: 0, dy: 0 }

// ─── Prepare cache ────────────────────────────────────────────────────────────

const prepareCache = new Map<string, PreparedTextWithSegments>()
function cached(text: string, font: string): PreparedTextWithSegments {
  const key = `${font}::${text}`
  let p = prepareCache.get(key)
  if (p === undefined) { p = prepareWithSegments(text, font); prepareCache.set(key, p) }
  return p
}

// ─── Knuth-Plass solver ───────────────────────────────────────────────────────

type KPLine = { text: string; wordWidth: number; spaceCount: number; isLastLine: boolean }

function isSp(s: string): boolean { return s.trim().length === 0 }

function computeKPLines(prepared: PreparedTextWithSegments, maxWidth: number): KPLine[] {
  const segs = prepared.segments
  const ws = prepared.widths
  const n = segs.length
  if (n === 0) return []

  // Break candidates: start, after each space, end
  const cands: number[] = [0]  // segIndex at each candidate
  for (let i = 0; i < n; i++) if (isSp(segs[i]!) && i + 1 < n) cands.push(i + 1)
  cands.push(n)

  const nc = cands.length
  const dp = new Float64Array(nc).fill(Infinity)
  const prev = new Int32Array(nc).fill(-1)
  dp[0] = 0

  for (let to = 1; to < nc; to++) {
    const isLast = to === nc - 1
    for (let from = to - 1; from >= 0; from--) {
      if (dp[from] === Infinity) continue
      const r = lineStats(segs, ws, cands[from]!, cands[to]!)
      if (r.nat > maxWidth * 2) break
      const bad = dp[from]! + kpBadness(r, maxWidth, isLast)
      if (bad < dp[to]!) { dp[to] = bad; prev[to] = from }
    }
  }

  // Traceback
  const breaks: number[] = []
  let cur = nc - 1
  while (cur > 0) {
    if (prev[cur] === -1) { cur--; continue }
    breaks.push(cur)
    cur = prev[cur]!
  }
  breaks.reverse()

  const lines: KPLine[] = []
  let fi = 0
  for (let i = 0; i < breaks.length; i++) {
    const ti = breaks[i]!
    lines.push(buildLine(segs, ws, cands[fi]!, cands[ti]!, ti === nc - 1))
    fi = ti
  }
  return lines
}

function lineStats(segs: readonly string[], ws: readonly number[], from: number, to: number) {
  let ww = 0; let sc = 0
  for (let i = from; i < to; i++) { if (isSp(segs[i]!)) sc++; else ww += ws[i]! }
  if (to > from && isSp(segs[to - 1]!)) sc--
  return { ww, sc, nat: ww + sc * normalSpaceWidth }
}

function kpBadness(r: { ww: number; sc: number; nat: number }, maxWidth: number, isLast: boolean): number {
  if (isLast) return r.ww > maxWidth ? HUGE_BADNESS : 0
  if (r.sc <= 0) { const sl = maxWidth - r.ww; return sl < 0 ? HUGE_BADNESS : sl * sl * 10 }
  const js = (maxWidth - r.ww) / r.sc
  if (js < 0 || js < normalSpaceWidth * INFEASIBLE_SPACE_RATIO) return HUGE_BADNESS
  const ratio = (js - normalSpaceWidth) / normalSpaceWidth
  return Math.abs(ratio) ** 3 * 1000
}

function buildLine(segs: readonly string[], ws: readonly number[], from: number, to: number, isLast: boolean): KPLine {
  let text = ''; let ww = 0; let sc = 0
  for (let i = from; i < to; i++) {
    const s = segs[i]!; text += s
    if (isSp(s)) sc++; else ww += ws[i]!
  }
  text = text.trimEnd()
  if (to > from && isSp(segs[to - 1]!)) sc--
  return { text, wordWidth: ww, spaceCount: sc, isLastLine: isLast }
}

// ─── Greedy layout (title, subtitle) ──────────────────────────────────────────

function layoutGreedy(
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
  let cursor = { segmentIndex: 0, graphemeIndex: 0 }
  const lines: PositionedLine[] = []
  let lineTop = startY
  while (true) {
    const blocked = getRectIntervalsForBand(obstacles, lineTop, lineTop + lineHeight, 16, 8)
    const slots = carveTextLineSlots({ left: colLeft, right: colRight }, blocked)
    if (slots.length === 0) { lineTop += lineHeight; continue }
    let slot = slots[0]!
    for (let i = 1; i < slots.length; i++) {
      const c = slots[i]!
      if ((c.right - c.left) > (slot.right - slot.left)) slot = c
    }
    const line = layoutNextLine(prepared, cursor, slot.right - slot.left)
    if (line === null) break
    lines.push({ x: Math.round(slot.left), y: Math.round(lineTop), text: line.text, kind, font, lineHeight, wordSpacing: 0 })
    cursor = line.end
    lineTop += lineHeight
  }
  return { lines, endY: lineTop }
}

// ─── KP layout with obstacle routing (body paragraphs) ───────────────────────

function layoutKP(
  text: string,
  font: string,
  lineHeight: number,
  startY: number,
  colLeft: number,
  colRight: number,
  obstacles: Rect[],
  kind: LineKind,
): { lines: PositionedLine[]; endY: number } {
  const colWidth = colRight - colLeft
  const kpLines = computeKPLines(cached(text, font), colWidth)
  const lines: PositionedLine[] = []
  let lineTop = startY
  let ki = 0

  while (ki < kpLines.length) {
    const kp = kpLines[ki]!
    const blocked = getRectIntervalsForBand(obstacles, lineTop, lineTop + lineHeight, 16, 8)
    const slots = carveTextLineSlots({ left: colLeft, right: colRight }, blocked)

    if (slots.length === 0) { lineTop += lineHeight; continue }

    let slot = slots[0]!
    for (let i = 1; i < slots.length; i++) {
      const c = slots[i]!
      const cw = c.right - c.left; const bw = slot.right - slot.left
      if (cw > bw || (cw === bw && c.left < slot.left)) slot = c
    }
    const sw = slot.right - slot.left
    const natural = kp.wordWidth + kp.spaceCount * normalSpaceWidth

    let wordSpacing = 0
    if (!kp.isLastLine && kp.spaceCount > 0 && kp.wordWidth <= sw && natural >= colWidth * SHORT_LINE_RATIO) {
      wordSpacing = (sw - kp.wordWidth) / kp.spaceCount - normalSpaceWidth
    }

    lines.push({ x: Math.round(slot.left), y: Math.round(lineTop), text: kp.text, kind, font, lineHeight, wordSpacing })
    lineTop += lineHeight
    ki++
  }

  return { lines, endY: lineTop }
}

// ─── Page layout ──────────────────────────────────────────────────────────────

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

  const obs0W = Math.round(colWidth * 0.22)
  const obs0H = Math.round(obs0W * 0.9)
  const obs1W = Math.round(colWidth * 0.18)
  const obs1H = Math.round(obs1W * 1.3)

  // Pass 1: find titleEndY
  for (const seg of ESSAY) {
    if (seg.kind === 'title') {
      const sz = titleFontSize(colWidth)
      const r = layoutGreedy(seg.text, `700 ${sz}px ${BODY_FONT_FAMILY}`, Math.round(sz * 1.1), y, colLeft, colRight, [], 'title')
      y = r.endY + 28; continue
    }
    if (seg.kind === 'subtitle') {
      const r = layoutGreedy(seg.text, SUBTITLE_FONT, SUBTITLE_LINE_HEIGHT, y, colLeft, colRight, [], 'subtitle')
      y = r.endY + 56; titleEndY = y; break
    }
  }

  // Obstacle rects — obs0 is draggable
  const obs0Rect: Rect = {
    x: (colRight - obs0W) + drag.dx,
    y: (titleEndY + Math.round(colWidth * 1.85)) + drag.dy,
    width: obs0W, height: obs0H,
  }
  const obs1Rect: Rect = {
    x: colLeft,
    y: titleEndY + Math.round(colWidth * 1.85) + Math.round(colWidth * 2.3),
    width: obs1W, height: obs1H,
  }
  const obstacleRects = [obs0Rect, obs1Rect]

  // Pass 2: full layout
  y = PAGE_TOP
  for (const seg of ESSAY) {
    if (seg.kind === 'title') {
      const sz = titleFontSize(colWidth)
      const r = layoutGreedy(seg.text, `700 ${sz}px ${BODY_FONT_FAMILY}`, Math.round(sz * 1.1), y, colLeft, colRight, [], 'title')
      lines.push(...r.lines); y = r.endY + 28; continue
    }
    if (seg.kind === 'subtitle') {
      const r = layoutGreedy(seg.text, SUBTITLE_FONT, SUBTITLE_LINE_HEIGHT, y, colLeft, colRight, [], 'subtitle')
      lines.push(...r.lines); y = r.endY + 56; continue
    }
    if (seg.kind === 'section-break') { y += SECTION_BREAK_HEIGHT; continue }
    if (seg.kind === 'image') {
      const imgW = Math.min(colWidth, 460)
      images.push({ x: Math.round(colLeft + (colWidth - imgW) / 2), y, width: imgW, height: IMAGE_HEIGHT, caption: seg.caption })
      y += IMAGE_HEIGHT + PARA_GAP * 2; continue
    }
    if (seg.kind === 'paragraph') {
      const kind: LineKind = seg.muted ? 'muted' : 'body'
      const r = layoutKP(seg.text, BODY_FONT, BODY_LINE_HEIGHT, y, colLeft, colRight, obstacleRects, kind)
      lines.push(...r.lines); y = r.endY + PARA_GAP
    }
  }

  return {
    lines, images,
    obstacles: [{ rect: obs0Rect, draggable: true }, { rect: obs1Rect, draggable: false }],
    totalHeight: y + PAGE_BOTTOM_PAD,
  }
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
    const cap = document.createElement('span'); cap.className = 'image-caption'
    el.appendChild(cap); stage.appendChild(el); imagePool.push(el)
  }
  for (let i = count; i < imagePool.length; i++) imagePool[i]!.style.display = 'none'
}

const obstaclePool: HTMLDivElement[] = []
let dragAttached = false

function syncObstaclePool(count: number): void {
  while (obstaclePool.length < count) {
    const el = document.createElement('div'); el.className = 'obstacle'
    stage.appendChild(el); obstaclePool.push(el)
  }
  for (let i = count; i < obstaclePool.length; i++) obstaclePool[i]!.style.display = 'none'
  if (!dragAttached && obstaclePool.length > 0) { attachDragHandlers(obstaclePool[0]!); dragAttached = true }
}

function attachDragHandlers(el: HTMLDivElement): void {
  const label = document.createElement('span')
  label.className = 'obstacle-label'
  label.textContent = 'Force · Finance · Institutions · Media · Norms'
  el.appendChild(label)

  el.addEventListener('pointerdown', e => {
    e.preventDefault()
    drag.active = true; drag.startPageX = e.pageX; drag.startPageY = e.pageY
    drag.startDX = drag.dx; drag.startDY = drag.dy
    el.setPointerCapture(e.pointerId); el.style.cursor = 'grabbing'
  })
  el.addEventListener('pointermove', e => {
    if (!drag.active) return
    drag.dx = drag.startDX + (e.pageX - drag.startPageX)
    drag.dy = drag.startDY + (e.pageY - drag.startPageY)
    scheduleRender()
  })
  el.addEventListener('pointerup', e => {
    drag.active = false; el.releasePointerCapture(e.pointerId); el.style.cursor = ''
  })
}

function commitLayout(state: PageState): void {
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
    ;(el.querySelector('.image-caption') as HTMLElement).textContent = img.caption
  }

  syncObstaclePool(state.obstacles.length)
  for (let i = 0; i < state.obstacles.length; i++) {
    const obs = state.obstacles[i]!; const el = obstaclePool[i]!
    el.style.display = ''; el.style.left = `${obs.rect.x}px`; el.style.top = `${obs.rect.y}px`
    el.style.width = `${obs.rect.width}px`; el.style.height = `${obs.rect.height}px`
    el.className = obs.draggable ? 'obstacle obstacle--draggable' : 'obstacle'
  }
}

// ─── Render loop ──────────────────────────────────────────────────────────────

let scheduled = false
function render(): void { commitLayout(computeLayout(document.documentElement.clientWidth)) }
function scheduleRender(): void {
  if (scheduled) return
  scheduled = true
  requestAnimationFrame(() => { scheduled = false; render() })
}

await document.fonts.ready
window.addEventListener('resize', scheduleRender)
render()
