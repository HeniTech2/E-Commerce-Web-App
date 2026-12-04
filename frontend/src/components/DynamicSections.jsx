import { useEffect, useRef, useState } from "react";
import { cldImage, cldSrcSet, cldBgUrl, cldVideo, cldPoster } from "../lib/cloudinary";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const justify = {
  left: "flex-start",
  center: "center",
  right: "flex-end",
};

const textAlign = {
  left: "left",
  center: "center",
  right: "right",
};

// NEW: a video that plays by itself (muted, looping) while it is on screen and
// pauses when it scrolls away. Browsers only allow autoplay when the video is muted,
// so the visitor can turn the sound on with the controls. Visitors who ask their
// device to reduce motion get a normal click-to-play video instead.
const AutoVideo = ({ src, poster, className, style }) => {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    el.muted = true; // React does not always set the muted attribute, so set it here

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || typeof IntersectionObserver === "undefined") return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          const p = el.play();
          if (p && p.catch) p.catch(() => {}); // autoplay blocked: the poster and controls stay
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
      style={style}
    />
  );
};

const DynamicSections = () => {
  const [sections, setSections] = useState([]);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${BASE_URL}/api/customizer/sections`);
        const data = await res.json();
        if (data.success) {
          setSections(data.sections.filter((s) => s.isVisible));
        }
      } catch (_) {}
    };
    load();
  }, []);

  if (sections.length === 0) return null;

  return (
    <>
      {sections.map((section) => {
        const textPos = section.position || "center";
        const imgPos = section.imagePosition || "center";

        const bgStyle = section.bgImageUrl
          ? {
              backgroundImage: `url('${cldBgUrl(section.bgImageUrl, 1920)}')`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }
          : section.bgColor
          ? { background: section.bgColor }
          : {};

        const images = [
          section.imageUrl,
          section.image2Url,
          section.image3Url,
          section.image4Url,
        ].filter(Boolean);

        const hasImages = images.length > 0;
        const single = images.length === 1;

        const gridCols =
          images.length === 1 ? "grid-cols-1"
          : images.length === 2 ? "grid-cols-2"
          : images.length === 3 ? "grid-cols-3"
          : "grid-cols-2 md:grid-cols-4";

        const imgMaxH = single ? "480px" : "300px";
        const imgWidths = single ? [640, 1000, 1400] : [320, 500, 800];
        const imgSizes = single
          ? "(min-width: 1280px) 1200px, 100vw"
          : "(min-width: 1024px) 25vw, 50vw";

        // ── Video grid setup ──
        const videos = Array.isArray(section.videoUrls) ? section.videoUrls.filter(Boolean) : [];
        const hasVideos = videos.length > 0;

        const videoGridCols =
          videos.length === 1 ? "grid-cols-1"
          : videos.length === 2 ? "grid-cols-1 sm:grid-cols-2"
          : videos.length <= 4 ? "grid-cols-2"
          : "grid-cols-2 md:grid-cols-3";

        const videoMaxH = videos.length === 1 ? "480px" : "320px";
        const videoW = videos.length === 1 ? 1280 : 800;

        return (
          <section key={section.id} style={bgStyle}>
            <div className="max-w-7xl mx-auto px-5 md:px-8 py-16 flex flex-col gap-10">

              {/* TEXT BLOCK */}
              {(section.type === "text" || section.type === "text_image") && (
                section.title || section.body
              ) && (
                <div className="flex" style={{ justifyContent: justify[textPos] }}>
                  <div className="max-w-2xl" style={{ textAlign: textAlign[textPos] }}>
                    {section.title && (
                      <h2 className="font-display text-2xl md:text-4xl font-semibold text-ink mb-3">
                        {section.title}
                      </h2>
                    )}
                    {section.body && (
                      <p className="text-base text-stone leading-relaxed whitespace-pre-line">
                        {section.body}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* IMAGE GRID */}
              {(section.type === "image" || section.type === "text_image") && hasImages && (
                <div className="flex flex-col" style={{ alignItems: justify[imgPos] }}>
                  <div
                    className={`grid ${gridCols} gap-4`}
                    style={{ width: imgPos === "center" ? "100%" : "auto", maxWidth: "100%" }}
                  >
                    {images.map((url, i) => (
                      <img
                        key={i}
                        src={cldImage(url, { w: imgWidths[imgWidths.length - 1], crop: "limit" })}
                        srcSet={cldSrcSet(url, imgWidths, { crop: "limit" })}
                        sizes={imgSizes}
                        alt={section.title ? `${section.title} ${i + 1}` : `Image ${i + 1}`}
                        loading="lazy"
                        className="rounded-2xl w-full object-cover border border-border shadow-card"
                        style={{ maxHeight: imgMaxH }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* VIDEO GRID — up to 6 videos, each plays by itself while visible (muted) */}
              {section.type === "video" && hasVideos && (
                <div className="flex flex-col items-center gap-6">
                  {section.title && (
                    <h2 className="font-display text-2xl md:text-4xl font-semibold text-ink text-center">
                      {section.title}
                    </h2>
                  )}
                  {section.body && (
                    <p className="text-base text-stone text-center max-w-2xl leading-relaxed whitespace-pre-line">
                      {section.body}
                    </p>
                  )}
                  <div className={`grid ${videoGridCols} gap-4 w-full max-w-5xl`}>
                    {videos.map((url, i) => (
                      <AutoVideo
                        key={i}
                        src={cldVideo(url, { w: videoW })}
                        poster={cldPoster(url, { w: videoW })}
                        className="w-full rounded-2xl border border-border shadow-card object-cover bg-blush"
                        style={{ maxHeight: videoMaxH }}
                      />
                    ))}
                  </div>
                </div>
              )}

            </div>
          </section>
        );
      })}
    </>
  );
};

export default DynamicSections;