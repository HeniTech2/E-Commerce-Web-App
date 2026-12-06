// Floating glass product cards on both sides of the model (CSS 3D, no extra library).
// The focused product is the one on the model, so it is not repeated in the rail.

export default function ProductRail({ items, cursor, wornIds, onPick, compact, formatPrice }) {
  const cardW = compact ? 78 : 128;
  const gap = compact ? 64 : 150; // empty space in the middle for the model
  const step = compact ? 72 : 120;
  const visible = compact ? 2 : 3;
  const total = items.length;

  return (
    <div
      role="group"
      aria-label="Products to try on"
      className="pointer-events-none absolute inset-x-0 bottom-3 z-20 sm:bottom-6"
      style={{ height: compact ? 150 : 232, perspective: "1100px" }}
    >
      <div className="relative h-full w-full" style={{ transformStyle: "preserve-3d" }}>
        {items.map((p, i) => {
          // shortest distance around the loop, so both sides stay filled
          let off = i - cursor;
          if (off > total / 2) off -= total;
          if (off < -total / 2) off += total;
          const abs = Math.abs(off);
          if (abs === 0 || abs > visible + 1) return null;

          const side = Math.sign(off);
          const hidden = abs > visible;
          const x = side * (gap + (abs - 1) * step);
          const id = p.id || p._id;
          const worn = wornIds.has(id);
          const image = (Array.isArray(p.image) ? p.image : [p.image]).filter(Boolean)[0];

          return (
            <button
              key={id}
              type="button"
              onClick={() => onPick(p)}
              tabIndex={hidden ? -1 : 0}
              aria-hidden={hidden || undefined}
              aria-pressed={worn}
              aria-label={`Try on ${p.name}, ${formatPrice(p.price)}`}
              className={`absolute bottom-0 left-1/2 rounded-2xl border bg-white/45 p-1.5 text-left shadow-[0_18px_40px_-18px_rgba(131,24,67,0.45)] backdrop-blur-md transition-[transform,opacity] duration-500 ease-out motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-600 ${
                hidden ? "pointer-events-none" : "pointer-events-auto"
              } ${worn ? "border-pink-500 ring-2 ring-pink-400/70" : "border-white/70"}`}
              style={{
                width: cardW,
                opacity: hidden ? 0 : Math.max(0.45, 1 - (abs - 1) * 0.2),
                transform: `translateX(calc(-50% + ${x}px)) translateZ(${-(abs - 1) * 50}px) rotateY(${-side * 28}deg)`,
              }}
            >
              {image && (
                <img
                  src={image}
                  alt=""
                  loading="lazy"
                  draggable={false}
                  className="aspect-[4/5] w-full rounded-xl object-cover"
                />
              )}
              <span className="mt-1.5 block truncate px-0.5 text-[11px] font-semibold text-ink">
                {p.name}
              </span>
              <span className="block px-0.5 font-mono text-[11px] text-slate-700">
                {formatPrice(p.price)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}