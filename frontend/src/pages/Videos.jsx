import { useContext, useState } from "react";
import { Link } from "react-router-dom";
import { HiPlay, HiArrowRight, HiOutlineVideoCamera } from "react-icons/hi";
import { ShopContext, currency } from "../context/ShopContext";
import { cldImage, cldVideo, cldPoster } from "../lib/cloudinary";

// Shows every product that has a video. Nothing downloads until a video is played.
const Videos = () => {
  const { products, productsLoading } = useContext(ShopContext);
  const [playingId, setPlayingId] = useState(null); // only one video plays at a time

  const withVideo = (products || []).filter((p) => p.video);

  if (productsLoading && withVideo.length === 0) {
    return <div className="mx-auto max-w-7xl px-5 py-24 text-center text-stone">Loading…</div>;
  }

  if (withVideo.length === 0) {
    return (
      <div className="mx-auto max-w-7xl px-5 py-24 text-center">
        <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-primaryLight">
          <HiOutlineVideoCamera className="text-primary" size={34} />
        </div>
        <h1 className="mb-2 font-display text-3xl font-semibold text-ink">No videos yet</h1>
        <p className="mb-6 text-stone">Product videos will appear here soon.</p>
        <Link to="/shop" className="btn-rose">
          Browse products <HiArrowRight />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-8 md:px-8 md:py-10">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-medium text-ink md:text-4xl">
          Videos <span className="text-xl text-stone md:text-2xl">({withVideo.length})</span>
        </h1>
        <p className="mt-1 text-sm text-stone">See our products in motion.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {withVideo.map((p) => {
          const pid = p.id || p._id;
          const images = (Array.isArray(p.image) ? p.image : [p.image]).filter(Boolean);
          const poster = cldPoster(p.video, { w: 800 }) || cldImage(images[0], { w: 800 });
          const isPlaying = playingId === pid;

          return (
            <div key={pid} className="overflow-hidden rounded-3xl border border-border bg-white shadow-card">
              <div className="relative aspect-[4/5] w-full bg-blush">
                {isPlaying ? (
                  <video
                    src={cldVideo(p.video, { w: 800 })}
                    poster={poster}
                    controls
                    autoPlay
                    playsInline
                    className="h-full w-full object-cover"
                    onEnded={() => setPlayingId(null)}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setPlayingId(pid)}
                    aria-label={`Play video: ${p.name}`}
                    className="group relative block h-full w-full"
                  >
                    {poster ? (
                      <img
                        src={poster}
                        alt={p.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="h-full w-full bg-blush" />
                    )}
                    <span className="absolute inset-0 flex items-center justify-center bg-ink/10 transition-colors group-hover:bg-ink/20">
                      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/90 text-primary shadow-soft">
                        <HiPlay size={30} />
                      </span>
                    </span>
                  </button>
                )}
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