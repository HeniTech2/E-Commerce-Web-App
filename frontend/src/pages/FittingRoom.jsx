import { lazy, Suspense, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { HiChevronLeft, HiChevronRight, HiOutlineShoppingCart, HiX } from "react-icons/hi";
import { toast } from "sonner";
import { ShopContext, currency, categories } from "../context/ShopContext";
import ProductRail from "../components/fitting/ProductRail";
import { getFitSpec, hasWebGL, SLOT_LABEL } from "../lib/fitting";

// The 3D engine is only downloaded when someone opens this page
const FittingStage = lazy(() => import("../components/fitting/FittingStage"));

const pidOf = (p) => p.id || p._id;

function useReducedMotion() {
  const [reduce, setReduce] = useState(
    () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduce(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduce;
}

function useWidth(ref) {
  const [width, setWidth] = useState(1024);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return width;
}

export default function FittingRoom() {
  const { products, productsLoading, addToCart } = useContext(ShopContext);
  const [params] = useSearchParams();

  const [tab, setTab] = useState("all");
  const [cursorId, setCursorId] = useState(null);
  const [outfit, setOutfit] = useState({}); // slot -> product currently worn
  const [sizes, setSizes] = useState({}); // productId -> chosen size
  const [hintGone, setHintGone] = useState(false);

  const stageRef = useRef(null);
  const width = useWidth(stageRef);
  const compact = width < 640;
  const reduceMotion = useReducedMotion();
  const webgl = useMemo(() => hasWebGL(), []);

  useEffect(() => {
    document.title = "Fitting Room — Yuna";
  }, []);

  // Only products that are in stock can be tried on
  const items = useMemo(
    () => products.filter((p) => (p.stock ?? 99) > 0 && (tab === "all" || p.category === tab)),
    [products, tab]
  );
  const cursor = Math.max(0, items.findIndex((p) => pidOf(p) === cursorId));
  const focused = items[cursor];

  // First visit: dress the model in a starting look (or the product from ?item=<id>)
  const seeded = useRef(false);
  useEffect(() => {
    if (seeded.current || products.length === 0) return;
    seeded.current = true;
    const inStock = products.filter((p) => (p.stock ?? 99) > 0);
    const pick = (slot) => inStock.find((p) => getFitSpec(p) === slot);
    const requested = inStock.find((p) => pidOf(p) === params.get("item"));
    const start = [pick("dress"), pick("earrings"), requested].filter(Boolean);
    const look = {};
    start.forEach((p) => {
      look[getFitSpec(p)] = p;
    });
    setOutfit(look);
    const focus = requested || pick("dress") || inStock[0];
    if (focus) setCursorId(pidOf(focus));
  }, [products, params]);

  const wear = useCallback((p) => {
    setOutfit((prev) => ({ ...prev, [getFitSpec(p)]: p }));
    setCursorId(pidOf(p));
  }, []);

  const takeOff = (slot) =>
    setOutfit((prev) => {
      const next = { ...prev };
      delete next[slot];
      return next;
    });

  const step = (dir) => {
    if (!items.length) return;
    wear(items[(cursor + dir + items.length) % items.length]);
  };

  const selectTab = (id) => {
    setTab(id);
    const list = products.filter((p) => (p.stock ?? 99) > 0 && (id === "all" || p.category === id));
    if (list[0]) wear(list[0]);
  };

  const onKeyDown = (e) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      step(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      step(-1);
    }
  };

  // ── cart logic ──
  const sizeFor = (p) => {
    const list = (p.sizes || []).filter(Boolean);
    if (list.length <= 1) return list[0] || "default";
    return sizes[pidOf(p)] || null;
  };

  const addFocused = async () => {
    if (!focused) return;
    const size = sizeFor(focused);
    if (!size) {
      toast.error("Please choose a size first");
      return;
    }
    await addToCart(pidOf(focused), size);
    toast.success("Added to cart");
  };

  const worn = Object.values(outfit);
  const wornIds = new Set(worn.map(pidOf));
  const lookTotal = worn.reduce((sum, p) => sum + p.price, 0);

  const addLook = async () => {
    const missing = worn.find((p) => !sizeFor(p));
    if (missing) {
      setCursorId(pidOf(missing));
      toast.error(`Choose a size for ${missing.name}`);
      return;
    }
    for (const p of worn) {
      await addToCart(pidOf(p), sizeFor(p));
    }
    toast.success(`${worn.length} item${worn.length === 1 ? "" : "s"} added to cart`);
  };

  const formatPrice = (n) => `${currency} ${Number(n).toLocaleString()}`;
  const focusedImage = focused
    ? (Array.isArray(focused.image) ? focused.image : [focused.image]).filter(Boolean)[0]
    : null;
  const tabs = [{ id: "all", label: "All" }, ...categories];

  return (
    <section
      aria-label="Virtual fitting room"
      className="relative isolate overflow-hidden"
      style={{ background: "linear-gradient(180deg,#fdeef5 0%,#f8d9e7 48%,#efc2d6 100%)" }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{ background: "radial-gradient(60% 50% at 50% 38%, rgba(255,255,255,0.85), rgba(255,255,255,0) 70%)" }}
      />
      <h1 className="sr-only">Yuna 3D fitting room</h1>

      {/* category pills */}
      <div className="relative z-30 mx-auto flex max-w-7xl justify-center px-4 pt-5 sm:pt-8">
        <div
          role="tablist"
          aria-label="Product categories"
          className="flex max-w-full gap-1 overflow-x-auto rounded-full border border-white/70 bg-white/50 p-1 shadow-card backdrop-blur-md"
        >
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => selectTab(t.id)}
              className={`min-h-[44px] shrink-0 rounded-full px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-600 ${
                tab === t.id ? "bg-white text-ink shadow-card" : "text-slate-700 hover:bg-white/60"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* stage */}
      <div
        ref={stageRef}
        tabIndex={0}
        onKeyDown={onKeyDown}
        aria-keyshortcuts="ArrowLeft ArrowRight"
        className="relative mx-auto h-[68vh] max-h-[760px] min-h-[470px] w-full max-w-7xl rounded-3xl outline-none focus-visible:ring-2 focus-visible:ring-pink-600/70"
      >
        {/* giant background word, like the "FIT" in the reference */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[6%] select-none text-center font-display font-extrabold leading-none"
          style={{ fontSize: "clamp(6.5rem, 26vw, 21rem)", color: "rgba(255,255,255,0.65)" }}
        >
          YUNA
        </div>

        {productsLoading && products.length === 0 ? (
          <p role="status" className="absolute inset-0 flex items-center justify-center text-sm font-medium text-slate-700">
            Setting up the fitting room…
          </p>
        ) : items.length === 0 ? (
          <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm font-medium text-slate-700">
            Nothing in stock in this category right now.
          </p>
        ) : webgl ? (
          <div
            role="img"
            aria-label={`3D model wearing: ${worn.map((p) => p.name).join(", ") || "nothing yet"}. Drag to rotate.`}
            className="absolute inset-0"
          >
            <Suspense
              fallback={
                <p role="status" className="absolute inset-0 flex items-center justify-center text-sm font-medium text-slate-700">
                  Loading the 3D stage…
                </p>
              }
            >
              <FittingStage
                outfit={outfit}
                reduceMotion={reduceMotion}
                compact={compact}
                onInteract={() => setHintGone(true)}
              />
            </Suspense>
          </div>
        ) : (
          // Browsers without WebGL still get a usable page
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
            {focusedImage && (
              <img src={focusedImage} alt={focused?.name} className="h-2/3 rounded-2xl object-cover shadow-dropdown" />
            )}
            <p className="text-sm text-slate-700">3D view isn’t supported on this device, so photos are shown instead.</p>
          </div>
        )}

        {items.length > 0 && (
          <>
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous product"
              className="absolute left-2 top-1/2 z-30 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-white/70 text-ink shadow-card backdrop-blur-md hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-600"
            >
              <HiChevronLeft size={22} />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next product"
              className="absolute right-2 top-1/2 z-30 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-white/70 text-ink shadow-card backdrop-blur-md hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-600"
            >
              <HiChevronRight size={22} />
            </button>

            <ProductRail
              items={items}
              cursor={cursor}
              wornIds={wornIds}
              onPick={wear}
              compact={compact}
              formatPrice={formatPrice}
            />
          </>
        )}

        {webgl && !hintGone && items.length > 0 && (
          <p className="pointer-events-none absolute left-1/2 top-3 z-20 -translate-x-1/2 rounded-full bg-white/70 px-3 py-1 text-xs font-medium text-slate-700 backdrop-blur-md">
            Drag to rotate
          </p>
        )}
      </div>

      {/* screen readers hear what changed */}
      <p className="sr-only" aria-live="polite">
        {focused ? `Trying on ${focused.name}, ${formatPrice(focused.price)}` : ""}
      </p>

      {/* info + cart bar */}
      {focused && (
        <div className="relative z-30 mx-auto -mt-2 max-w-4xl px-4 pb-8 sm:pb-12">
          <div className="rounded-3xl border border-white/70 bg-white/60 p-4 shadow-dropdown backdrop-blur-xl sm:p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-pink-700">
                  {SLOT_LABEL[getFitSpec(focused)]} · {focused.category}
                </p>
                <h2 className="truncate font-display text-lg font-bold text-ink">{focused.name}</h2>
                <p className="font-mono text-sm font-semibold text-ink">{formatPrice(focused.price)}</p>
              </div>

              {(focused.sizes || []).filter(Boolean).length > 1 && (
                <div role="group" aria-label="Size" className="flex flex-wrap gap-2">
                  {focused.sizes.map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={sizes[pidOf(focused)] === s}
                      onClick={() => setSizes((prev) => ({ ...prev, [pidOf(focused)]: s }))}
                      className={`min-h-[44px] min-w-[44px] rounded-xl border px-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-600 ${
                        sizes[pidOf(focused)] === s
                          ? "border-ink bg-ink text-white"
                          : "border-slate-300 bg-white text-ink hover:border-ink"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={addFocused}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-ink px-4 text-sm font-semibold text-white hover:bg-ink2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-600 focus-visible:ring-offset-2"
                >
                  <HiOutlineShoppingCart size={18} /> Add to cart
                </button>
                <Link
                  to={`/product/${pidOf(focused)}`}
                  className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-ink hover:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-600"
                >
                  Details
                </Link>
              </div>
            </div>

            {worn.length > 0 && (
              <div className="mt-4 flex flex-col gap-3 border-t border-white/80 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <ul className="flex flex-wrap gap-2" aria-label="Your look">
                  {Object.entries(outfit).map(([slot, p]) => (
                    <li
                      key={slot}
                      className="flex items-center gap-1 rounded-full border border-white/80 bg-white/80 py-1 pl-3 pr-1 text-xs font-medium text-ink"
                    >
                      <span className="max-w-[10rem] truncate">
                        {SLOT_LABEL[slot]}: {p.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => takeOff(slot)}
                        aria-label={`Take off ${p.name}`}
                        className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-600"
                      >
                        <HiX size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={addLook}
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl bg-pink-600 px-4 text-sm font-semibold text-white hover:bg-pink-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-600 focus-visible:ring-offset-2"
                >
                  Add full look · {formatPrice(lookTotal)}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}