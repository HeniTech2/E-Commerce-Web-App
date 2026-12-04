import { useContext, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { HiArrowRight, HiOutlineVideoCamera } from "react-icons/hi";
import { ShopContext, currency } from "../context/ShopContext";
import { cldImage, cldVideo, cldPoster } from "../lib/cloudinary";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

// A video that plays by itself (muted, looping) while it is on screen and pauses when it
// scrolls away. Browsers only allow autoplay when the video is muted, so the visitor can
// turn the sound on with the controls. With "reduce motion" on, it waits for a click.
const AutoVideo = ({ src, poster, className }) => {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    el.muted = true;

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || typeof IntersectionObserver === "undefined") return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          const p = el.play();
          if (p && p.catch) p.catch(() => {});
        } else {
          el.pause();
        }
      },
      { threshold: 0.4 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [src]);

  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      muted
      loop
      controls
      playsInline
      preload="metadata"
      className={className}
    />
  );
};

// Shows (1) the videos the admin added in Customizer → Page Sections (type "Video")
// and (2) every product that has a video. Each one plays by itself while on screen.
const Videos = () => {
  const { products, productsLoading } = useContext(ShopContext);
  const [sectionVideos, setSectionVideos] = useState([]);
  const [sectionsLoading, setSectionsLoading] = useState(true);

  // Videos from the admin's custom page sections (the same ones shown on the home page)
  useEffect(() => {
    let alive = true;
    fetch(`${BASE_URL}/api/customizer/sections`)
      .then((r) => r.json())
      .then((d) => {
        if (!alive || !d.success) return;
        const list = (d.sections || [])
          .filter((s) => s.isVisible && s.type === "video")
          .flatMap((s) =>
            (Array.isArray(s.videoUrls) ? s.videoUrls : [])
              .filter(Boolean)
              .map((url, i) => ({ key: `section-${s.id}-${i}`, url, title: s.title || "" }))
          );
        setSectionVideos(list);
      })
      .catch(() => {})
      .finally(() => alive && setSectionsLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  const productVideos = (products || []).filter((p) => p.video);
  const total = sectionVideos.length + productVideos.length;

  if ((productsLoading || sectionsLoading) && total === 0) {
    return <div className="mx-auto max-w-7xl px-5 py-24 text-center text-stone">Loading…</div>;
  }

  if (total === 0) {
    return (
      <div className="mx-auto max-w-7xl px-5 py-24 text-center">
        <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-primaryLight">
          <HiOutlineVideoCamera className="text-primary" size={34} />
        </div>
        <h1 className="mb-2 font-display text-3xl font-semibold text-ink">No videos yet</h1>
        <p className="mb-6 text-stone">Videos will appear here soon.</p>
        <Link to="/shop" className="btn-rose">
          Browse products <HiArrowRight />
        </Link>
      </div>
    );
  }

  const frame = "relative aspect-[4/5] w-full bg-blush";
  const media = "h-full w-full object-cover";

  return (
    <div className="mx-auto max-w-7xl px-5 py-8 md:px-8 md:py-10">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-medium text-ink md:text-4xl">
          Videos <span className="text-xl text-stone md:text-2xl">({total})</span>
        </h1>
        <p className="mt-1 text-sm text-stone">See our products in motion.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {/* Videos added by the admin in Customizer → Page Sections */}
        {sectionVideos.map((v) => (
          <div key={v.key} className="overflow-hidden rounded-3xl border border-border bg-white shadow-card">
            <div className={frame}>
              <AutoVideo src={cldVideo(v.url, { w: 800 })} poster={cldPoster(v.url, { w: 800 })} className={media} />
            </div>
            {v.title && (
              <div className="p-4">
                <p className="line-clamp-1 font-display text-base font-semibold text-ink">{v.title}</p>
              </div>
            )}
          </div>
        ))}

        {/* Product videos */}
        {productVideos.map((p) => {
          const pid = p.id || p._id;
          const images = (Array.isArray(p.image) ? p.image : [p.image]).filter(Boolean);
          const poster = cldPoster(p.video, { w: 800 }) || cldImage(images[0], { w: 800 });

          return (
            <div key={pid} className="overflow-hidden rounded-3xl border border-border bg-white shadow-card">
              <div className={frame}>
                <AutoVideo src={cldVideo(p.video, { w: 800 })} poster={poster} className={media} />
              </div>

              <div className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="line-clamp-1 font-display text-base font-semibold text-ink">{p.name}</p>
                  {p.price != null && (
                    <p className="text-sm font-bold text-primary">
                      {currency} {Number(p.price).toLocaleString()}
                    </p>
                  )}
                </div>
                <Link to={`/product/${pid}`} className="btn-outline-rose shrink-0 !px-4 !py-2 text-xs">
                  View product
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Videos;