// The app's own themes (Settings → Look & Home): a tint for the page and its cards, on top of dark or
// light, which stay their own choice. The colours are index.css [data-skin]; `dots` is what the picker
// shows of each: page, card and raised card, dark and light.
export interface Skin { id: string, dark: [string, string, string], light: [string, string, string] }
const PLAIN: Skin = { id: 'plain', dark: ['#000000', '#1c1c1e', '#2c2c2e'], light: ['#f2f2f7', '#ffffff', '#ececef'] }
export const SKINS: readonly Skin[] = [
  PLAIN,
  { id: 'graphite', dark: ['#121315', '#1f2124', '#2a2c30'], light: ['#ebecee', '#ffffff', '#e2e3e6'] },
  { id: 'midnight', dark: ['#0a1020', '#151e33', '#1e2942'], light: ['#eaf0fa', '#ffffff', '#e0e8f5'] },
  { id: 'ocean', dark: ['#06151a', '#10272f', '#18353f'], light: ['#e6f3f6', '#ffffff', '#d9ebef'] },
  { id: 'forest', dark: ['#0a1410', '#14231d', '#1d3028'], light: ['#eaf3ee', '#ffffff', '#deebe4'] },
  { id: 'plum', dark: ['#150c1c', '#251831', '#322241'], light: ['#f4ecf8', '#ffffff', '#eadff1'] },
  { id: 'ember', dark: ['#16100c', '#271d17', '#352821'], light: ['#f6efe6', '#ffffff', '#ede3d5'] },
]
/** The theme to draw: one this version does not know is the plain one. */
export const skinOf = (S: { skin?: unknown } | null | undefined): Skin => SKINS.find(s => s.id === S?.skin) || PLAIN
