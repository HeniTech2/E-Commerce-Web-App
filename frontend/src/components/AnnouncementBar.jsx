import { currency } from "../context/ShopContext";
import { YunaFlower } from "./YunaLogo";

// Edit these lines to change the scrolling messages. Keep them true to what the shop does.
const MESSAGES = [
  `Flat ${currency} 150 delivery`,
  "7-day easy exchange",
  "Pay with Chapa, telebirr, CBE or cash on delivery",
  "New arrivals every week",
];

// Slim, site-wide marquee: seamless loop, pauses on hover,
// and stays still for visitors who prefer reduced motion.
const AnnouncementBar = () => {
  const Row = ({ hidden = false }) => (
    <ul className="yuna-marquee-row flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {MESSAGES.map((m) => (
        <li key={m} className="flex shrink-0 items-center gap-8 pr-8 text-xs font-medium tracking-wide">
          <span>{m}</span>
          <YunaFlower size={12} color="#F4B6CB" center="#3B2430" />
        </li>
      ))}
    </ul>
  );

  return (
    <div className="group relative overflow-hidden bg-ink text-white/90" role="region" aria-label="Store announcements">
      <style>{`
        @keyframes yuna-marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        .yuna-marquee-track { width: max-content; animation: yuna-marquee 32s linear infinite; }
        .group:hover .yuna-marquee-track { animation-play-state: paused; }
        @media (prefers-reduced-motion: reduce) { .yuna-marquee-track { animation: none; } }
      `}</style>

      {/* soft fade at both edges */}
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-ink to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-ink to-transparent" />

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