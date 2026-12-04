import { useEffect, useState } from "react";

// Shows a 3D model (.glb) the customer can rotate, zoom and view in AR on a phone.
// The viewer library is large, so it only loads when a customer opens the 3D view.
const ProductModelViewer = ({ src, name }) => {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    import("@google/model-viewer")
      .then(() => alive && setReady(true))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  if (failed) {
    return (
      <div className="flex h-full w-full items-center justify-center p-6 text-center text-sm text-stone">
        The 3D view could not load. Please check your connection and try again.
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="flex h-full w-full items-center justify-center text-sm text-stone">Loading 3D view…</div>
    );
  }

  return (
    <div className="relative h-full w-full">
      <model-viewer
        src={src}
        alt={`3D model of ${name}`}
        camera-controls=""
        auto-rotate=""
        touch-action="pan-y"
        shadow-intensity="1"
        exposure="1"
        ar=""
        ar-modes="webxr scene-viewer quick-look"
        style={{ width: "100%", height: "100%", background: "transparent" }}
      />
      <p className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 rounded-full bg-white/80 px-3 py-1 text-[11px] font-medium text-ink2">
        Drag to rotate · pinch to zoom
      </p>
    </div>
  );
};

export default ProductModelViewer;