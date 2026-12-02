import { useRef, useState } from "react";
import { HiPlayCircle, HiPause, HiSpeakerWave, HiSpeakerXMark, HiXMark } from "react-icons/hi2";
import { cldVideo, cldPoster } from "../lib/cloudinary";

/**
 * ProductVideoSection
 * Video section on the product detail page. Video + poster are served from Cloudinary.
 * Pass `videoUrl` (string) and `productName` (string).
 */
const ProductVideoSection = ({ videoUrl, productName }) => {
  const videoRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [expanded, setExpanded] = useState(false);

  if (!videoUrl) return null;

  const optimizedVideo = cldVideo(videoUrl, { w: 1280 });
  const poster = cldPoster(videoUrl, { w: 1280 });

  const safePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    const p = v.play();
    if (p && typeof p.then === "function") {
      p.then(() => setPlaying(true)).catch(() => setPlaying(false));
    } else {
      setPlaying(true);
    }
  };

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      safePlay();
    } else {
      v.pause();
      setPlaying(false);
    }
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  const handleTimeUpdate = () => {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    setProgress((v.currentTime / v.duration) * 100);
  };

  const handleSeek = (e) => {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    v.currentTime = ratio * v.duration;
  };

  const handleEnded = () => setPlaying(false);

  return (
    <div className="mt-16 border-t border-border pt-12">
      {/* Section header */}
      <div className="flex items-center gap-3 mb-6">
        <span className="w-1 h-7 rounded-full bg-primary block" />
        <h2 className="font-display text-2xl font-semibold text-ink">Product Video</h2>
      </div>

      {/* Compact preview — poster image only, video loads on click */}
      {!expanded ? (
        <div
          className="relative rounded-2xl overflow-hidden border border-border cursor-pointer group shadow-card bg-blush"
          onClick={() => {
            setExpanded(true);
            setTimeout(safePlay, 150);
          }}
        >
          {poster ? (
            <img
              src={poster}
              alt={`${productName} video preview`}
              loading="lazy"
              className="w-full h-72 object-cover"
            />
          ) : (
            <video
              src={optimizedVideo}
              className="w-full h-72 object-cover"
              muted
              playsInline
              preload="metadata"
            />
          )}

          {/* Rose overlay */}
          <div className="absolute inset-0 bg-plum/35 group-hover:bg-plum/25 transition-colors flex flex-col items-center justify-center gap-3">
            <div className="w-16 h-16 rounded-full bg-white/25 backdrop-blur-sm flex items-center justify-center border border-white/50 group-hover:scale-110 transition-transform">
              <HiPlayCircle className="text-white" size={40} />
            </div>
            <p className="text-white text-sm font-semibold tracking-wide drop-shadow">
              Watch {productName} in action
            </p>
          </div>
        </div>
      ) : (
        /* Expanded player */
        <div className="relative rounded-2xl overflow-hidden border border-primary/60 shadow-dropdown bg-black">
          {/* Close button */}
          <button
            onClick={() => {
              videoRef.current?.pause();
              setPlaying(false);
              setExpanded(false);
            }}
            className="absolute top-3 right-3 z-10 bg-black/60 text-white rounded-full p-1.5 hover:bg-primary transition-colors"
            aria-label="Close video"
          >
            <HiXMark size={16} />
          </button>

          {/* Video element */}
          <video
            ref={videoRef}
            src={optimizedVideo}
            poster={poster}
            className="w-full max-h-[480px] object-contain"
            onTimeUpdate={handleTimeUpdate}
            onEnded={handleEnded}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            playsInline
            preload="auto"
          />

          {/* Custom controls bar */}
          <div className="bg-sidebar/95 px-4 py-3 flex flex-col gap-2">
            {/* Progress bar */}
            <div
              className="w-full h-1.5 bg-white/20 rounded-full cursor-pointer"
              onClick={handleSeek}
            >
              <div
                className="h-full bg-accent rounded-full transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            {/* Buttons row */}
            <div className="flex items-center gap-3">
              <button
                onClick={togglePlay}
                className="text-white hover:text-accent transition-colors"
                aria-label={playing ? "Pause" : "Play"}
              >
                {playing ? <HiPause size={22} /> : <HiPlayCircle size={22} />}
              </button>
              <button
                onClick={toggleMute}
                className="text-white hover:text-accent transition-colors"
                aria-label={muted ? "Unmute" : "Mute"}
              >
                {muted ? <HiSpeakerXMark size={20} /> : <HiSpeakerWave size={20} />}
              </button>
              <span className="text-white/60 text-xs ml-auto">{productName}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductVideoSection;