// TeteFit mark. Upstream attribution is retained in LICENSE and NOTICE.
export function BrandMark({ height = 24, color = '#963c65', className, style }) {
  return <svg className={className} viewBox="0 0 48 48" width={height} height={height} fill="none" stroke={color} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" style={{ flex: 'none', ...style }}>
    <path d="M24 40 7 23C-1 14 10 3 19 12l5 5 5-5c9-9 20 2 12 11Z"/>
    <path d="M9 25h9l4-7 5 13 4-6h8"/>
  </svg>
}
export default function BrandLogo({ size = 34, as: Tag = 'span', className = '', style }) {
  return <Tag className={('brand-lockup tf-lockup ' + className).trim()} dir="ltr" style={{ fontSize: size, ...style }}>
    <BrandMark height={size} className="tf-mark"/><span className="tf-logo-text">Tete<span>Fit</span></span>
  </Tag>
}
