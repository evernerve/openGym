import { APP_NAME } from '../lib/app-name.ts'
import { MARK_BLUE, MARK_BOX, MARK_PATH } from '../lib/brand-mark.js'

// The Colossus logo: the mark (lib/brand-mark.js) and the name. The mark keeps its own blue: the
// accent is the user's, the logo is not. Never mirrored in RTL.

/** The mark alone, `height` px high (width follows). `color` only for a one-colour use. */
export function BrandMark({ height = 24, color = MARK_BLUE, className, style }) {
  const [, , w, h] = MARK_BOX
  return (
    <svg className={className} viewBox={MARK_BOX.join(' ')} width={height * w / h} height={height}
      fill={color} aria-hidden="true" focusable="false" style={{ flex: 'none', ...style }}>
      <path d={MARK_PATH} />
    </svg>
  )
}

/** The mark above the name at `size` px type (index.css .brand-lockup). */
export default function BrandLogo({ size = 34, as: Tag = 'span', className = '', style }) {
  return (
    <Tag className={('brand-lockup ' + className).trim()} dir="ltr" style={{ fontSize: size, ...style }}>
      <BrandMark height={size * 2.2} />{APP_NAME}
    </Tag>
  )
}
