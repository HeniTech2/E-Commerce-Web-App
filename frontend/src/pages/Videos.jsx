import { useContext, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { HiPlay, HiArrowRight } from "react-icons/hi";
import { ShopContext, currency } from "../context/ShopContext";
import { cldVideo, cldPoster } from "../lib/cloudinary";
import { YunaFlower } from "../components/YunaLogo";

// One card: shows the video's first frame, and loads the video only after the customer presses play.
const VideoCard = ({ product, playing, onPlay }) => {
  const poster = cldPoster(product.video, { w: 640 });

  return (
    <div className="group overflow-hidden rounded-3xl border border-border bg-white shadow-card">
      <div className="relative aspect-[4/5] w-full bg-blush">
        {playing ? (
          <video
            src={cldVideo(product.video, { w: 720 })}
            poster={poster}
            controls
            autoPlay
            playsInline
            preload="none"
            className="h-full w-full bg-black object-cover"
          />
        ) : (
          <button
            type="button"
            onClick={onPlay}
            aria-label={`Play video for ${product.name}`}
            className="absolute inset-0 h-full w-full"
          >
            {poster ? (
              <img
                src={poster}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-blush-gradient">
                <YunaFlower size={56} />
              </div>
            )}
            <span className="absolute inset-0 flex items-center justify-center bg-ink/10 transition-colors group-hover:bg-ink/20">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/90 text-primary shadow-soft">
                <HiPlay size={26} />
              </span>
            </span>
          </button>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 p-4">
        <div className="min-w-0">
          <p className="line-clamp-1 font-display text-base font-semibold text-ink">{product.name}</p>
          <p className="text-sm font-bold text-primary">
            {currency} {Number(product.price || 0).toLocaleString()}
          </p>
        </div>
        <Link
          to={`/product/${product.id}`}
          className="btn-outline-rose flex shrink-0 items-center gap-1 !px-4 !py-2 text-xs"
        >
          View product <HiArrowRight size={12} />
        </Link>
      </div>
    </div>
  );
};

const Videos = () => {
  const { products, productsLoading } = useContext(ShopContext);
  const [playingId, setPlayingId] = useState(null); // only one video plays at a time

  const withVideo = useMemo(() => (products || []).filter((p) => p.video), [products]);

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 md:px-8 md:py-14">
      <h1 className="font-display text-3xl font-medium text-ink md:text-4xl">Videos</h1>
      <p className="mb-8 mt-1 text-sm text-stone">Watch our products in action before you buy.</p>

      {productsLoading && withVideo.length === 0 ? (
        <p className="py-16 text-center text-stone">Loading…</p>
      ) : withVideo.length === 0 ? (
        <div className="rounded-3xl border border-border bg-white py-16 text-center shadow-card">
          <p className="font-display text-xl font-semibold text-ink">No videos yet</p>
          <p className="mb-5 mt-1 text-sm text-stone">Product videos will appear here once they are added.</p>
          <Link to="/shop" className="btn-rose !py-2.5 text-sm">
            Browse the shop <HiArrowRight />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {withVideo.map((p) => (
            <VideoCard
              key={p.id}
              product={p}
              playing={playingId === p.id}
              onPlay={() => setPlayingId(p.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default Videos;