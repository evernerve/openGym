// How the screens are laid out, to taste: Settings → Look & Home → Layout options, and the same page
// from a workout's Layout menu (components/LayoutOptions.jsx). Saved as S.look, only what was changed;
// most of it is drawn by index.css from the attributes lookAttrs puts on <html>.
export const LOOK_DEFAULT = Object.freeze({
  bigTitle: true,     // each tab's title on a line of its own under its buttons, as in Strong
  reach: true,        // pulling a tab down at its top brings it to the thumb (lib/reach.js)
  boxes: true,        // Home, Stats, Profile, Settings: cards as boxes, or blended with the page
  wkBoxes: false,     // the same for the exercises of a workout
  lines: true,        // a thin line where a box would have ended
  corners: 'soft',    // square | soft | round
  space: 'normal',    // tight | normal | roomy
  roundPics: false,
  listPics: true,     // the pictures in the exercise lists
  pic: 'small',       // the still by an exercise's name: off | small | large (Cards and List can also play it whole, S.gifSize)
  nameColor: true,
  last: true,         // last time's numbers: a column, or a line over the sets beside − and +
  plates: true,
  rest: true,         // the line with the rest between two sets
  bar: true,          // the progress bar in the workout's header
  greenSets: true,
  histStats: true,
  histEx: true,
})
export type Look = { -readonly [K in keyof typeof LOOK_DEFAULT]: (typeof LOOK_DEFAULT)[K] extends boolean ? boolean : string }

const CHOICES: Record<string, string[]> = {
  corners: ['square', 'soft', 'round'], space: ['tight', 'normal', 'roomy'], pic: ['off', 'small', 'large'],
}

export function lookOf(S: any): Look {
  const saved = S?.look && typeof S.look === 'object' ? S.look : {}
  const out: any = { ...LOOK_DEFAULT }
  // Hiding every animation hid Compact's picture too, before it had a choice of its own.
  if (S?.gifSize === 'off') out.pic = 'off'
  for (const k of Object.keys(LOOK_DEFAULT)) {
    const v = saved[k]
    if (CHOICES[k] ? CHOICES[k].includes(v) : typeof v === 'boolean') out[k] = v
  }
  return out
}

/** Changes one option on a draft state. */
export const setLook = (S: any, k: keyof typeof LOOK_DEFAULT, v: boolean | string) => { S.look = { ...(S.look || {}), [k]: v } }

/** The attributes for <html>; null takes one off, so the defaults leave the page as it always was. */
export function lookAttrs(S: any): Record<string, string | null> {
  const l = lookOf(S)
  return {
    'data-title': l.bigTitle ? null : 'small',
    'data-reach': l.reach ? null : 'off',
    'data-boxes': l.boxes ? null : 'off',
    'data-wk-boxes': l.wkBoxes ? null : 'off',
    'data-lines': l.lines ? null : 'off',
    'data-corners': l.corners === 'soft' ? null : l.corners,
    'data-space': l.space === 'normal' ? null : l.space,
    'data-pics': l.roundPics ? 'round' : null,
    'data-list-pics': l.listPics ? null : 'off',
    'data-names': l.nameColor ? null : 'plain',
    'data-green-sets': l.greenSets ? null : 'off',
  }
}
