export type Rect = { x: number; y: number; width: number; height: number }
export type Interval = { left: number; right: number }

export function getRectIntervalsForBand(
  rects: Rect[],
  bandTop: number,
  bandBottom: number,
  horizontalPadding: number,
  verticalPadding: number,
): Interval[] {
  const intervals: Interval[] = []
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i]!
    if (bandBottom <= r.y - verticalPadding || bandTop >= r.y + r.height + verticalPadding) continue
    intervals.push({ left: r.x - horizontalPadding, right: r.x + r.width + horizontalPadding })
  }
  return intervals
}

export function carveTextLineSlots(base: Interval, blocked: Interval[]): Interval[] {
  let slots: Interval[] = [base]
  for (let bi = 0; bi < blocked.length; bi++) {
    const interval = blocked[bi]!
    const next: Interval[] = []
    for (let si = 0; si < slots.length; si++) {
      const slot = slots[si]!
      if (interval.right <= slot.left || interval.left >= slot.right) {
        next.push(slot)
        continue
      }
      if (interval.left > slot.left) next.push({ left: slot.left, right: interval.left })
      if (interval.right < slot.right) next.push({ left: interval.right, right: slot.right })
    }
    slots = next
  }
  return slots.filter(s => s.right - s.left >= 50)
}
