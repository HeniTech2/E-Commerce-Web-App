import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { HiArrowRight } from "react-icons/hi";
import { currency } from "../context/ShopContext";
import { cldImage } from "../lib/cloudinary";

// A scroll-driven "walk through the collection" section.
// The stage stays pinned while the visitor scrolls. Each product photo fades and
// slowly zooms in, and the caption changes. It only moves images with CSS
// transforms, so it stays light on phones. No extra library is needed.

const firstImage = (p) => (Array.isArray(p?.image) ? p.image[0] : p?.image);
const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));

const ScrollStory = ({ products = [], max = 4 }) => {
  const chapters = useMemo(
    () => {
      const seen = new Set();
      return products
        .filter((p) => {
          if (!firstImage(p) || seen.has(p.id)) return false;
          seen.add(p.id);
          return true;
        })
        .slice(0, max);
    },
    [products, max]
  );

  const wrapRef = useRef(null);
  const [progress, setProgress] = useState(0); // 0 → 1 across the whole section
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduced(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    if (reduced || chapters.length < 2) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = wrapRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const scrollable = rect.height - window.innerHeight;
      setProgress(scrollable > 0 ? clamp(-rect.top / scrollable) : 0);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [reduced, chapters.length]);

  if (chapters.length < 2) return null;

  // Simple stacked version for visitors who prefer less motion.
  if (reduced) {
    return (
      <section className="mx-auto max-w-7xl px-5 py-10 md:px-8">
        <h2 className="mb-6 font-display text-2xl font-semibold text-ink md:text-[28px]">The Collection</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          {chapters.map((p) => (
            <Link key={p.id} to={`/product/${p.id}`} className="group overflow-hidden rounded-3xl border border-border bg-white shadow-card">
              <img
                src={cldImage(firstImage(p), { w: 900, h: 700, crop: "fill" })}
                alt={p.name}
                loading="lazy"
                className="h-64 w-full object-cover"
              />
              <div className="p-4">
                <p className="font-display text-lg font-semibold text-ink">{p.name}</p>
                <p className="text-sm text-primary">{currency} {Number(p.price).toLocaleString()}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    );
  }

  const n = chapters.length;
  const position = progress * (n - 1); // 0 … n-1
  const active = Math.round(position);

  return (
    <section ref={wrapRef} style={{ height: `${n * 90 + 40}vh` }} className="relative" aria-label="Collection story">
      <div className="sticky top-0 h-screen overflow-hidden bg-ink">
        {/* Photos */}
        {chapters.map((p, i) => {
          const distance = Math.abs(position - i); // 0 = in front
          const opacity = clamp(1 - distance * 1.4);
          const scale = 1 + clamp(position - i + 0.5) * 0.12; // slow push-in
          return (
            <img
              key={p.id}
              src={cldImage(firstImage(p), { w: 1600, q: "auto:good" })}
              alt={i === active ? p.name : ""}
              loading={i === 0 ? "eager" : "lazy"}
              className="absolute inset-0 h-full w-full object-cover will-change-transform"
              style={{ opacity, transform: `scale(${scale})` }}
            />
          );
        })}

        {/* Dark gradient so the text is easy to read */}
        <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/25 to-ink/30" />

        {/* Title */}
        <p className="absolute left-5 top-6 font-display text-sm tracking-[0.25em] text-white/80 md:left-10 md:top-10">
          THE COLLECTION
        </p>

        {/* Captions */}
        <div className="absolute inset-x-0 bottom-0 px-5 pb-14 md:px-10 md:pb-16">
          {chapters.map((p, i) => {
            const visible = clamp(1 - Math.abs(position - i) * 2.2);
            return (
              <div
                key={p.id}
                className="absolute inset-x-5 bottom-14 max-w-xl md:inset-x-10 md:bottom-16"
                style={{
                  opacity: visible,
                  transform: `translateY(${(1 - visible) * 24}px)`,
                  pointerEvents: i === active ? "auto" : "none",
                }}
                aria-hidden={i !== active}
              >
                <p className="mb-2 text-xs font-semibold tracking-[0.2em] text-accent">
                  {String(i + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
                </p>
                <h3 className="font-display text-3xl font-medium leading-tight text-white md:text-5xl">{p.name}</h3>
                <p className="mt-2 text-base text-white/80">
                  {currency} {Number(p.price).toLocaleString()}
                </p>
                <Link
                  to={`/product/${p.id}`}
                  tabIndex={i === active ? 0 : -1}
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-ink transition-colors hover:bg-primaryLight"
                >
                  View product <HiArrowRight />
                </Link>
              </div>
            );
          })}
        </div>

        {/* Progress dots */}
        <div className="absolute right-4 top-1/2 flex -translate-y-1/2 flex-col gap-2 md:right-8" aria-hidden="true">
          {chapters.map((p, i) => (
            <span
              key={p.id}
              className={`block w-1.5 rounded-full transition-all ${i === active ? "h-7 bg-white" : "h-1.5 bg-white/40"}`}
            />
          ))}
        </div>

        <p className="absolute bottom-4 left-1/2 -translate-x-1/2 text-[11px] tracking-widest text-white/60">
          {progress < 0.98 ? "SCROLL" : ""}
        </p>
      </div>
    </section>
  );
};

export default ScrollStory;