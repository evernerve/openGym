// Android's stretch at the end of a scroll (EdgeStretchPlugin.java), for the screens without a tab
// bar. Nothing to do anywhere else: a browser and the iPhone have no such bridge.
type Shell = { ColossusEdge?: { stretch?: (on: boolean) => void } }

export function setEdgeStretch(on: boolean, win: Shell = globalThis as Shell): void {
  try { win.ColossusEdge?.stretch?.(on) } catch { /* an older shell */ }
}

/** Whether a row must hold touchmove back itself. Android's own engine leaves a sideways swipe to a
    `touch-action: pan-y` row, so there a listener only makes every scroll wait for the page. */
export const needsTouchGuard = (ua: string = globalThis.navigator?.userAgent || ''): boolean => !/Android/i.test(ua)
