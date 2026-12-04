import { useEffect, useState } from "react";

// Shows a 3D model (.glb) the customer can rotate, zoom and view in AR on a phone.
// The viewer library is large, so it only loads when a customer opens the 3D view.
// The box has its own fixed shape (4:5), so the model never collapses to zero height.
const Box = ({ children }) => (
  <div className="relative aspect-[4/5] w-full overflow-hidden">{children}</div>
);

const ProductModelViewer = ({ src, name }) => {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [modelError, setModelError] = useState(false);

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
      <Box>
        <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-stone">
          The 3D view could not load. Please check your connection and try again.
        </div>
      </Box>
    );
  }

  if (!ready) {
    return (
      <Box>
        <div className="absolute inset-0 flex items-center justify-center text-sm text-stone">Loading 3D view…</div>
      </Box>
    );
  }

  return (
    <Box>
      <model-viewer
        ref={(el) => {
          if (!el) return;
          el.onerror = () => setModelError(true);
        }}
        src={src}
        alt={`3D model of ${name}`}
        camera-controls=""
        auto-rotate=""
        touch-action="pan-y"
        shadow-intensity="1"
        exposure="1"
        ar=""
        ar-modes="webxr scene-viewer quick-look"
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", background: "transparent" }}
      />
      {modelError ? (
        <div className="absolute inset-0 flex items-center justify-center bg-blush/90 p-6 text-center text-sm text-stone">
          This 3D file could not be opened. Check that the link is a public .glb file.
        </div>
      ) : (
        <p className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 rounded-full bg-white/80 px-3 py-1 text-[11px] font-medium text-ink2">
          Drag to rotate · pinch to zoom
        </p>
      )}
    </Box>
  );
};

export default ProductModelViewer;