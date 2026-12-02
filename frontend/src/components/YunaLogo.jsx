// Yuna flower mark + wordmark. Used in the storefront, footer and admin panel.
export const YunaFlower = ({ size = 36, color = "#D6618A", center = "#FFF1F5" }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
    <g transform="translate(32 32)" fill={color}>
      {[0, 72, 144, 216, 288].map((r) => (
        <ellipse key={r} rx="8" ry="16" cy="-14" transform={`rotate(${r})`} />
      ))}
    </g>
    <circle cx="32" cy="32" r="5" fill={center} />
  </svg>
);

const YunaLogo = ({ name = "Yuna", subtitle, size = 36, textClass = "text-2xl", color }) => (
  <span className="inline-flex items-center gap-2.5">
    <YunaFlower size={size} />
    <span className="leading-none">
      <span className={`font-display font-semibold tracking-tight ${textClass}`} style={color ? { color } : undefined}>
        {name}
      </span>
      {subtitle && <span className="mt-1 block text-[11px] text-stone">{subtitle}</span>}
    </span>
  </span>
);

export default YunaLogo;