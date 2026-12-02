import { useStorefrontTheme, SF_DEFAULTS } from "../context/StorefrontThemeContext";
import { YunaFlower } from "./YunaLogo";

// Slim, site-wide marquee: seamless loop, pauses on hover,
// and stays still for visitors who prefer reduced motion.
// Messages, colours and on/off are managed in Admin > Marketing.
const AnnouncementBar = () => {
  const sf = useStorefrontTheme();
  const t = { ...SF_DEFAULTS, ...sf };

  const messages = String(t.marqueeText || "")
    .split("\n")
    .map((m) => m.trim())
    .filter(Boolean);

  if (!t.marqueeEnabled || messages.length === 0) return null;

  const bg = t.marqueeBg || "#3B2430";
  const color = t.marqueeColor || "#FFFFFF";

  const Row = ({ hidden = false }) => (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {messages.map((m, i) => (
        <li key={`${m}-${i}`} className="flex shrink-0 items-center gap-8 pr-8 text-xs font-medium tracking-wide">
          <span>{m}</span>
          <YunaFlower size={12} color="#F4B6CB" center={bg} />
        </li>
      ))}
    </ul>
  );

  return (
    <div className="group relative overflow-hidden" style={{ background: bg, color }} role="region" aria-label="Store announcements">
      <style>{`
        @keyframes yuna-marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        .yuna-marquee-track { width: max-content; animation: yuna-marquee 32s linear infinite; }
        .group:hover .yuna-marquee-track { animation-play-state: paused; }
        @media (prefers-reduced-motion: reduce) { .yuna-marquee-track { animation: none; } }
      `}</style>

      {/* soft fade at both edges */}
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12" style={{ background: `linear-gradient(to right, ${bg}, transparent)` }} />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12" style={{ background: `linear-gradient(to left, ${bg}, transparent)` }} />

      <div className="yuna-marquee-track flex py-2">
        <Row />
        <Row hidden />
        <Row hidden />
        <Row hidden />
        <Row hidden />
        <Row hidden />
      </div>
    </div>
  );
};

export default AnnouncementBar;