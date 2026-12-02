import { useEffect, useState } from "react";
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

              {/* VIDEO GRID — up to 6 videos, nothing downloads until played */}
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
                      <video
                        key={i}
                        src={cldVideo(url, { w: videoW })}
                        poster={cldPoster(url, { w: videoW })}
                        controls
                        playsInline
                        preload="none"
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