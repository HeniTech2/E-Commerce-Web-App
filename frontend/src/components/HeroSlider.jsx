import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { HiArrowRight, HiChevronLeft, HiChevronRight } from "react-icons/hi";
import { cldImage, cldSrcSet } from "../lib/cloudinary";

const AUTOPLAY_MS = 5500;
const SWIPE_PX = 50;

/*
  Home hero slider (design 3 and 5: "1 / 4" counter + arrows).

  slides = [
    {
      id, badge, title, accent, subtitle, image,
      primary:   { label, to },
      secondary: { label, to },   // optional
    },
  ]
*/
const HeroSlider = ({ slides = [] }) => {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef(null);

  const count = slides.length;
  const multiple = count > 1;

  // If the slide list shrinks (products load or change), keep the index valid.
  useEffect(() => {
    if (index >= count) setIndex(0);
  }, [count, index]);

  const go = useCallback(
    (next) => {
      if (count === 0) return;
      setIndex(((next % count) + count) % count);
    },
    [count]
  );

  // Autoplay. Pauses on hover/focus/touch and is off for "reduce motion" users.
  useEffect(() => {
    if (!multiple || paused) return undefined;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    const timer = setTimeout(() => go(index + 1), AUTOPLAY_MS);
    return () => clearTimeout(timer);
  }, [index, multiple, paused, go]);

  const onTouchStart = (e) => {
    touchX.current = e.touches[0].clientX;
    setPaused(true);
  };
  const onTouchEnd = (e) => {
    if (touchX.current !== null) {
      const dx = e.changedTouches[0].clientX - touchX.current;
      if (Math.abs(dx) > SWIPE_PX) go(index + (dx < 0 ? 1 : -1));
    }
    touchX.current = null;
    setPaused(false);
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowLeft") go(index - 1);
    if (e.key === "ArrowRight") go(index + 1);
  };

  if (count === 0) return null;

  return (
    <div
      className="relative overflow-hidden rounded-3xl border border-border bg-blush-gradient shadow-card"
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      onKeyDown={onKeyDown}
    >
      {/* soft decorative glows */}
      <span className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-accent/40 blur-3xl" />
      <span className="pointer-events-none absolute -bottom-20 left-1/3 h-52 w-52 rounded-full bg-primary/10 blur-3xl" />

      {/* All slides sit in the same grid cell, so the card keeps the height of the tallest one. */}
      <div className="grid">
        {slides.map((s, i) => {
          const active = i === index;
          const Heading = i === 0 ? "h1" : "h2"; // one h1 per page
          return (
            <div
              key={s.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${count}`}
              aria-hidden={!active}
              className={`col-start-1 row-start-1 grid items-center transition-[opacity,visibility] duration-500 md:grid-cols-2 ${
                active ? "visible opacity-100" : "invisible opacity-0"
              }`}
            >
              {/* Text */}
              <div className="relative z-10 px-7 pb-20 pt-12 md:px-14 md:pb-28 md:pt-20">
                {s.badge && <span className="chip mb-4">{s.badge}</span>}
                <Heading className="font-display text-4xl font-medium leading-[1.1] text-ink sm:text-5xl md:text-[56px]">
                  {s.title}
                  {s.accent && (
                    <>
                      <br />
                      <span className="italic text-primary">{s.accent}</span>
                    </>
                  )}
                </Heading>
                {s.subtitle && (
                  <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-ink2">{s.subtitle}</p>
                )}
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Link to={s.primary.to} className="btn-rose">
                    {s.primary.label} <HiArrowRight />
                  </Link>
                  {s.secondary && (
                    <Link to={s.secondary.to} className="btn-outline-rose">
                      {s.secondary.label}
                    </Link>
                  )}
                </div>
              </div>

              {/* Photo */}
              <div className="relative h-[340px] md:h-full md:min-h-[460px]">
                {s.image ? (
                  <img
                    src={cldImage(s.image, { w: 1000, h: 900, crop: "fill", gravity: "auto" })}
                    srcSet={cldSrcSet(s.image, [600, 900, 1200], { h: undefined, crop: "limit" })}
                    sizes="(min-width: 768px) 50vw, 100vw"
                    alt=""
                    fetchPriority={i === 0 ? "high" : "auto"}
                    loading={i === 0 ? "eager" : "lazy"}
                    className="absolute inset-0 h-full w-full object-cover md:[mask-image:linear-gradient(to_right,transparent,black_22%)]"
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-blush2 to-accent/40" />
                )}
                <span className="absolute right-6 top-8 text-right font-script text-3xl leading-tight text-ink2 drop-shadow-sm md:right-10 md:text-4xl">
                  Live
                  <br />
                  Beautifully <span className="text-primary">♡</span>
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Controls: arrows, "1 / 4" counter and dots */}
      {multiple && (
        <div className="absolute bottom-5 left-7 z-20 flex items-center gap-3 md:bottom-8 md:left-14">
          <button
            type="button"
            onClick={() => go(index - 1)}
            aria-label="Previous slide"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-white/90 text-ink shadow-card transition-colors hover:bg-primaryLight hover:text-primary"
          >
            <HiChevronLeft size={18} />
          </button>
          <span
            className="min-w-[3rem] text-center text-sm font-semibold tabular-nums text-ink2"
            aria-live="polite"
          >
            {index + 1} / {count}
          </span>
          <button
            type="button"
            onClick={() => go(index + 1)}
            aria-label="Next slide"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-white/90 text-ink shadow-card transition-colors hover:bg-primaryLight hover:text-primary"
          >
            <HiChevronRight size={18} />
          </button>

          <div className="ml-1 hidden items-center gap-1.5 sm:flex">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => go(i)}
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === index}
                className={`h-2 rounded-full transition-all duration-300 ${
                  i === index ? "w-6 bg-primary" : "w-2 bg-primary/30 hover:bg-primary/50"
                }`}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default HeroSlider;