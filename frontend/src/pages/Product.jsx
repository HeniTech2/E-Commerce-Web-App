import { useContext, useEffect, useRef, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  HiOutlineTruck,
  HiOutlineRefresh,
  HiOutlineShieldCheck,
  HiOutlineShoppingBag,
  HiCheck,
  HiHeart,
  HiOutlineHeart,
  HiChevronLeft,
  HiChevronRight,
  HiX,
  HiStar,
  HiArrowRight,
  HiChevronDown, // NEW
  HiOutlineCube, // NEW
} from "react-icons/hi";
import { HiPlayCircle, HiMagnifyingGlassPlus } from "react-icons/hi2";
import { ShopContext, currency, stockStatus } from "../context/ShopContext";
import ProductCard from "../components/ProductCard";
import ProductVideoSection from "../components/ProductVideoSection";
import ProductModelViewer from "../components/ProductModelViewer"; // NEW
import { cldImage, cldSrcSet } from "../lib/cloudinary";
import ProductReviews from "../components/ProductReviews";
import { discountPercent, isCssColor, makeVariant } from "../lib/productMeta";

const arrowBtn =
  "absolute top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow-card transition-opacity hover:bg-white md:flex [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100";

const TABS = ["Description", "Reviews", "Shipping & Returns"];

// NEW: one collapsible row (Key Features / Shipping Info), like the mockup
const AccordionRow = ({ title, children }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-t border-border">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between py-3.5 text-left text-sm font-semibold text-ink"
      >
        {title}
        <HiChevronDown size={18} className={`text-stone transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <div className="pb-4 text-sm text-stone">{children}</div>}
    </div>
  );
};

const Stars = ({ value = 0, size = 16 }) => (
  <span className="flex items-center">
    {[1, 2, 3, 4, 5].map((i) => (
      <HiStar
        key={i}
        size={size}
        className={i <= Math.round(value) ? "text-warning" : "text-border"}
      />
    ))}
  </span>
);

const ProductView = ({ id }) => {
  const {
    products,
    productsLoading,
    cart,
    updateQty,
    token,
    toggleWishlist,
    isWishlisted,
    categories,
  } = useContext(ShopContext);

  const product = products.find((p) => (p.id || p._id) === id);
  const pid = product ? product.id || product._id : null;
  const images = product
    ? (Array.isArray(product.image) ? product.image : [product.image]).filter(Boolean)
    : [];

  const [activeImg, setActiveImg] = useState(0);
  const [show3d, setShow3d] = useState(false); // NEW
  const [lightbox, setLightbox] = useState(false);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [selectedSize, setSelectedSize] = useState(null);
  const [sizeError, setSizeError] = useState(false);
  const [selectedColor, setSelectedColor] = useState(null); // NEW: colour choice
  const [colorError, setColorError] = useState(false); // NEW
  const [barVisible, setBarVisible] = useState(false);
  const [tab, setTab] = useState("Description");

  const scrollerRef = useRef(null);
  const addRef = useRef(null);
  const sizesRef = useRef(null);
  const touchX = useRef(0);

  // Start at the top of the page
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  // Show the sticky "Add to cart" bar (mobile) only when the main button is off-screen
  useEffect(() => {
    const el = addRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setBarVisible(!entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [pid]);

  // Lock page scroll while the photo viewer is open
  useEffect(() => {
    if (!lightbox) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [lightbox]);

  if (productsLoading) {
    return (
      <div className="mx-auto max-w-7xl animate-pulse px-5 py-10 md:px-8">
        <div className="grid gap-10 md:grid-cols-2">
          <div className="aspect-[4/5] rounded-3xl bg-blush2" />
          <div className="space-y-4 pt-4">
            <div className="h-4 w-24 rounded bg-blush2" />
            <div className="h-9 w-3/4 rounded bg-blush2" />
            <div className="h-8 w-40 rounded bg-blush2" />
            <div className="h-24 rounded bg-blush2" />
            <div className="h-12 rounded-full bg-blush2" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-7xl px-5 py-24 text-center">
        <h1 className="font-display text-2xl font-semibold text-ink">Product not found.</h1>
        <Link to="/shop" className="btn-rose mt-5">
          Back to shop
        </Link>
      </div>
    );
  }

  const n = images.length;
  const stockCount = product.stock ?? 99;
  const stock = stockStatus(stockCount);
  const outOfStock = stockCount <= 0;
  const hasVideo = !!product.video;
  const hasModel = !!product.model3d; // NEW
  const wishlisted = isWishlisted(pid);
  const categoryLabel =
    categories?.find((c) => c.id === product.category)?.label || product.category;
  const related = products
    .filter((p) => p.category === product.category && (p.id || p._id) !== pid)
    .slice(0, 4);

  // ── Gallery ───────────────────────────────────────────────
  const goTo = (i, smooth = true) => {
    if (!n) return;
    const next = (i + n) % n;
    const el = scrollerRef.current;
    if (el) el.scrollTo({ left: next * el.clientWidth, behavior: smooth ? "smooth" : "auto" });
    setActiveImg(next);
  };

  const onScroll = (e) => {
    const el = e.currentTarget;
    if (!el.clientWidth) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== activeImg) setActiveImg(i);
  };

  const onLightboxKey = (e) => {
    if (e.key === "Escape") setLightbox(false);
    if (e.key === "ArrowRight") goTo(activeImg + 1, false);
    if (e.key === "ArrowLeft") goTo(activeImg - 1, false);
  };

  // ── Actions ───────────────────────────────────────────────
  const handleAdd = () => {
    if (product.sizes?.length > 0 && !selectedSize) {
      setSizeError(true);
      setTimeout(() => setSizeError(false), 2000);
      toast.error("Please select a size first");
      sizesRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return false;
    }
    if (product.colors?.length > 0 && !selectedColor) {
      setColorError(true);
      setTimeout(() => setColorError(false), 2000);
      toast.error("Please select a colour first");
      return false;
    }
    const size = makeVariant(selectedSize || "default", selectedColor); // e.g. "M~Pink"
    const current = cart?.[pid]?.[size] || 0;
    if (current + qty > stockCount) {
      toast.error(`Only ${stockCount} in stock`);
      return false;
    }
    updateQty(pid, size, current + qty);
    setAdded(true);
    toast.success(`${qty > 1 ? qty + " × " : ""}${product.name} added to cart`);
    setTimeout(() => setAdded(false), 1800);
    return true;
  };

  const handleBuyNow = () => {
    if (handleAdd()) navigate("/checkout");
  };

  const handleWishlist = () => {
    if (!token) {
      toast.error("Sign in to save items");
      return;
    }
    toggleWishlist(pid);
    toast.success(wishlisted ? "Removed from wishlist" : "Saved to wishlist");
  };

  const reviewsLabel = product.reviews > 0 ? `Reviews (${product.reviews})` : "Reviews";

  return (
    <div className="mx-auto max-w-7xl px-5 pb-28 pt-6 md:px-8 md:pb-16 md:pt-8">
      {/* Breadcrumb */}
      <nav className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-stone md:mb-7" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-primary">Home</Link>
        <HiChevronRight size={12} />
        <Link to="/shop" className="hover:text-primary">Shop</Link>
        <HiChevronRight size={12} />
        <Link to={`/shop?cat=${product.category}`} className="hover:text-primary">
          {categoryLabel}
        </Link>
        <HiChevronRight size={12} />
        <span className="text-ink2">{product.name}</span>
      </nav>

      <div className="grid gap-8 md:grid-cols-[1.15fr_1fr] lg:gap-14">
        {/* ── Gallery ───────────────────────────────────────── */}
        <div className="flex gap-3">
          {/* Thumbnails (desktop, vertical) */}
          {n > 1 && (
            <div className="hidden max-h-[640px] w-20 shrink-0 flex-col gap-3 overflow-y-auto md:flex [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {images.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setShow3d(false);
                    goTo(i);
                  }}
                  aria-label={`Show photo ${i + 1}`}
                  className={`aspect-[4/5] w-20 shrink-0 overflow-hidden rounded-xl border-2 bg-blush transition-colors ${
                    activeImg === i ? "border-primary" : "border-transparent opacity-70 hover:opacity-100"
                  }`}
                >
                  <img
                    src={cldImage(img, { w: 160, h: 200, crop: "fill" })}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          {/* Main image */}
          <div className="group relative -mx-5 min-w-0 flex-1 overflow-hidden bg-gradient-to-b from-blush to-blush2 md:mx-0 md:rounded-3xl md:border md:border-border md:shadow-card">
            {show3d && hasModel ? (
              <div className="aspect-[4/5] w-full">
                <ProductModelViewer src={product.model3d} name={product.name} />
              </div>
            ) : n > 0 ? (
              <div
                ref={scrollerRef}
                onScroll={onScroll}
                className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {images.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setLightbox(true)}
                    aria-label="Zoom photo"
                    className="relative block aspect-[4/5] min-w-full cursor-zoom-in snap-center"
                  >
                    <img
                      src={cldImage(img, { w: 900, crop: "limit" })}
                      srcSet={cldSrcSet(img, [600, 900, 1400], { crop: "limit" })}
                      sizes="(min-width: 768px) 50vw, 100vw"
                      alt={i === 0 ? product.name : `${product.name} – photo ${i + 1}`}
                      loading={i === 0 ? "eager" : "lazy"}
                      fetchPriority={i === 0 ? "high" : "auto"}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex aspect-[4/5] items-center justify-center text-stoneLight">
                No photo
              </div>
            )}

            {product.bestseller && (
              <span className="absolute left-4 top-4 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-white shadow-soft">
                Bestseller
              </span>
            )}

            {hasVideo && (
              <button
                type="button"
                onClick={() =>
                  document.getElementById("product-video")?.scrollIntoView({ behavior: "smooth" })
                }
                className="absolute right-4 top-4 flex items-center gap-1.5 rounded-full bg-plum/80 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur transition-colors hover:bg-plum"
              >
                <HiPlayCircle size={15} /> Watch video
              </button>
            )}

            {/* NEW: switch between photos and the 3D model */}
            {hasModel && (
              <button
                type="button"
                onClick={() => setShow3d((v) => !v)}
                className="absolute bottom-4 left-4 z-10 flex items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-2 text-xs font-semibold text-ink shadow-card transition-colors hover:bg-white"
              >
                <HiOutlineCube size={16} className="text-primary" />
                {show3d ? "Back to photos" : "View in 3D"}
              </button>
            )}

            {n > 0 && !show3d && (
              <span className="pointer-events-none absolute bottom-4 right-4 hidden h-10 w-10 items-center justify-center rounded-full bg-white/90 text-ink2 shadow-card md:flex">
                <HiMagnifyingGlassPlus size={20} />
              </span>
            )}

            {n > 1 && !show3d && (
              <>
                <button
                  type="button"
                  aria-label="Previous photo"
                  onClick={() => goTo(activeImg - 1)}
                  className={`${arrowBtn} left-3`}
                >
                  <HiChevronLeft size={22} />
                </button>
                <button
                  type="button"
                  aria-label="Next photo"
                  onClick={() => goTo(activeImg + 1)}
                  className={`${arrowBtn} right-3`}
                >
                  <HiChevronRight size={22} />
                </button>
                <span className="absolute bottom-3 right-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white md:hidden">
                  {activeImg + 1}/{n}
                </span>
              </>
            )}
          </div>
        </div>

        {/* ── Product info ──────────────────────────────────── */}
        <div className="md:sticky md:top-24 md:self-start">
          <h1 className="font-display text-3xl font-medium leading-tight text-ink md:text-4xl">
            {product.name}
          </h1>

          {product.rating > 0 && (
            <div className="mt-3 flex items-center gap-2">
              <Stars value={product.rating} />
              <span className="text-sm font-semibold text-ink2">{product.rating.toFixed(1)}</span>
              {product.reviews > 0 && (
                <span className="text-sm text-stone">({product.reviews.toLocaleString()} reviews)</span>
              )}
            </div>
          )}

          {product.brand && (
            <p className="mt-3 text-sm text-stone">
              Brand: <span className="font-medium text-ink2">{product.brand}</span>
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
            <span className="text-3xl font-bold text-primary">
              {currency} {product.price.toLocaleString()}
            </span>
            {discountPercent(product) > 0 && (
              <>
                <span className="text-lg text-stone line-through">
                  {currency} {product.oldPrice.toLocaleString()}
                </span>
                <span className="rounded-full bg-primaryLight px-2.5 py-1 text-xs font-semibold text-primary">
                  {discountPercent(product)}% OFF
                </span>
              </>
            )}
            <span className={`flex items-center gap-1.5 text-sm font-medium ${stock.text}`}>
              <span className={`stock-dot ${stock.dot}`} />
              {stock.label}
            </span>
          </div>

          {product.description && (
            <p className="mt-4 line-clamp-4 leading-relaxed text-ink2">{product.description}</p>
          )}

          {/* Sizes */}
          {product.sizes?.length > 0 && (
            <div ref={sizesRef} className="mt-6">
              <p className="mb-2 text-sm font-semibold text-ink">
                Size
                {sizeError && (
                  <span className="ml-2 text-xs font-normal text-danger">— please select a size</span>
                )}
              </p>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setSelectedSize(s);
                      setSizeError(false);
                    }}
                    className={`h-11 min-w-[3rem] rounded-full border px-4 text-sm font-medium transition-colors ${
                      selectedSize === s
                        ? "border-primary bg-primaryLight text-primary"
                        : sizeError
                        ? "border-danger text-danger"
                        : "border-border bg-white text-ink2 hover:border-primary"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Colours (choose one) */}
          {product.colors?.length > 0 && (
            <div className="mt-6">
              <p className="mb-2 text-sm font-semibold text-ink">
                Colour{selectedColor ? `: ${selectedColor}` : ""}
                {colorError && (
                  <span className="ml-2 text-xs font-normal text-danger">— please select a colour</span>
                )}
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                {product.colors.map((c) =>
                  isCssColor(c) ? (
                    <button
                      key={c}
                      type="button"
                      title={c}
                      aria-label={c}
                      aria-pressed={selectedColor === c}
                      onClick={() => {
                        setSelectedColor(c);
                        setColorError(false);
                      }}
                      className={`h-8 w-8 rounded-full border-2 shadow-soft transition-transform ${
                        selectedColor === c
                          ? "scale-110 border-primary ring-2 ring-primaryLight"
                          : colorError
                          ? "border-danger"
                          : "border-border hover:border-primary"
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ) : (
                    <button
                      key={c}
                      type="button"
                      aria-pressed={selectedColor === c}
                      onClick={() => {
                        setSelectedColor(c);
                        setColorError(false);
                      }}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                        selectedColor === c
                          ? "border-primary bg-primaryLight text-primary"
                          : colorError
                          ? "border-danger text-danger"
                          : "border-border bg-white text-ink2 hover:border-primary"
                      }`}
                    >
                      {c}
                    </button>
                  )
                )}
              </div>
            </div>
          )}

          {/* Quantity */}
          <div className="mt-6">
            <p className="mb-2 text-sm font-semibold text-ink">Quantity</p>
            <div className="inline-flex items-center rounded-full border border-border bg-white">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="h-11 w-11 rounded-l-full text-lg font-semibold text-ink2 transition-colors hover:bg-blush"
              >
                −
              </button>
              <span className="w-10 text-center font-semibold text-ink">{qty}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQty((q) => Math.min(q + 1, Math.max(1, stockCount)))}
                className="h-11 w-11 rounded-r-full text-lg font-semibold text-ink2 transition-colors hover:bg-blush"
              >
                +
              </button>
            </div>
          </div>

          {/* Add to cart, wishlist, buy now */}
          <div ref={addRef} className="mt-6 space-y-3">
            <button
              type="button"
              onClick={handleAdd}
              disabled={outOfStock}
              className={`flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold transition-all ${
                outOfStock
                  ? "cursor-not-allowed bg-surface text-stoneLight"
                  : added
                  ? "bg-success text-white"
                  : "bg-rose-gradient text-white shadow-soft hover:brightness-105"
              }`}
            >
              {added ? (
                <>
                  <HiCheck size={18} /> Added to cart
                </>
              ) : outOfStock ? (
                "Out of stock"
              ) : (
                <>
                  <HiOutlineShoppingBag size={18} /> Add to Cart
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleWishlist}
              aria-pressed={wishlisted}
              className={`flex h-12 w-full items-center justify-center gap-2 rounded-full border text-sm font-semibold transition-colors ${
                wishlisted
                  ? "border-primary bg-primaryLight text-primary"
                  : "border-primary bg-white text-primary hover:bg-primaryLight"
              }`}
            >
              {wishlisted ? <HiHeart size={18} /> : <HiOutlineHeart size={18} />}
              {wishlisted ? "In Wishlist" : "Add to Wishlist"}
            </button>

            {!outOfStock && (
              <button
                type="button"
                onClick={handleBuyNow}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full border border-border bg-white text-sm font-semibold text-ink transition-colors hover:border-primary hover:text-primary"
              >
                Buy Now <HiArrowRight size={16} />
              </button>
            )}
          </div>

          {/* Feature row */}
          <div className="mt-7 grid grid-cols-3 gap-3 rounded-2xl border border-border bg-white/80 px-3 py-4 text-center shadow-card">
            {[
              { icon: HiOutlineTruck, title: "Free Shipping", text: "On orders over 500 ETB" },
              { icon: HiOutlineRefresh, title: "Easy Returns", text: "Hassle-free returns" },
              { icon: HiOutlineShieldCheck, title: "Secure Payment", text: "100% secure" },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex flex-col items-center gap-1">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primaryLight text-primary">
                  <Icon size={20} />
                </span>
                <p className="text-xs font-semibold text-ink">{title}</p>
                <p className="text-[11px] leading-tight text-stone">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Tabs ─────────────────────────────────────────────── */}
      <div className="mt-14">
        <div className="flex gap-6 overflow-x-auto border-b border-border [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {TABS.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setTab(name)}
              className={`-mb-px whitespace-nowrap border-b-2 pb-3 text-sm font-semibold transition-colors ${
                tab === name
                  ? "border-primary text-primary"
                  : "border-transparent text-stone hover:text-ink"
              }`}
            >
              {name === "Reviews" ? reviewsLabel : name}
            </button>
          ))}
        </div>

        <div className="max-w-3xl pt-6 text-sm leading-relaxed text-ink2">
          {tab === "Description" && (
            <>
              <p className="whitespace-pre-line">
                {product.description || "No description available for this product yet."}
              </p>

              {/* NEW: collapsible rows. Everything shown here comes from the product's own data. */}
              <div className="mt-6 border-b border-border">
                <AccordionRow title="Key Features">
                  <ul className="space-y-1.5">
                    {product.brand && (
                      <li>
                        Brand: <span className="font-medium text-ink2">{product.brand}</span>
                      </li>
                    )}
                    {product.category && (
                      <li>
                        Category:{" "}
                        <span className="font-medium text-ink2">
                          {[product.category, product.subCategory].filter(Boolean).join(" · ")}
                        </span>
                      </li>
                    )}
                    {product.sizes?.length > 0 && (
                      <li>
                        Sizes: <span className="font-medium text-ink2">{product.sizes.join(", ")}</span>
                      </li>
                    )}
                    {product.colors?.length > 0 && (
                      <li>
                        Colors: <span className="font-medium text-ink2">{product.colors.join(", ")}</span>
                      </li>
                    )}
                  </ul>
                </AccordionRow>
                <AccordionRow title="Care Instructions">
                  <ul className="space-y-1.5">
                    <li>Follow the care label on the item, if it has one</li>
                    <li>Keep it away from direct heat, damp and strong sunlight</li>
                    <li>Store it clean and dry</li>
                  </ul>
                </AccordionRow>
                <AccordionRow title="Shipping Info">
                  <ul className="space-y-1.5">
                    <li>Delivery in 2–5 days, Addis Ababa</li>
                    <li>7-day exchange</li>
                    <li>Pay with Chapa, CBE bank transfer or cash on delivery</li>
                  </ul>
                </AccordionRow>
              </div>
            </>
          )}

          {tab === "Reviews" && <ProductReviews product={product} />}

          {tab === "Shipping & Returns" && (
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <HiOutlineTruck className="mt-0.5 text-primary" size={20} />
                <div>
                  <p className="font-semibold text-ink">Delivery</p>
                  <p className="text-stone">2–5 days, Addis Ababa</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <HiOutlineRefresh className="mt-0.5 text-primary" size={20} />
                <div>
                  <p className="font-semibold text-ink">Returns</p>
                  <p className="text-stone">7-day exchange</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <HiOutlineShieldCheck className="mt-0.5 text-primary" size={20} />
                <div>
                  <p className="font-semibold text-ink">Payment</p>
                  <p className="text-stone">Chapa, CBE bank transfer or cash on delivery</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Video section */}
      {hasVideo && (
        <div id="product-video">
          <ProductVideoSection videoUrl={product.video} productName={product.name} />
        </div>
      )}

      {/* Related products */}
      {related.length > 0 && (
        <div className="mt-16">
          <div className="mb-6 flex items-end justify-between">
            <h2 className="font-display text-2xl font-semibold text-ink md:text-[28px]">
              You May Also Like
            </h2>
            <Link
              to={`/shop?cat=${product.category}`}
              className="flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              View All <HiChevronRight size={14} />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-4 md:gap-x-6">
            {related.map((p) => (
              <ProductCard key={p.id || p._id} product={p} />
            ))}
          </div>
        </div>
      )}

      {/* Sticky add-to-cart bar (mobile only) */}
      {!outOfStock && (
        <div
          className={`fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white/95 px-4 pt-3 backdrop-blur transition-transform duration-300 md:hidden ${
            barVisible ? "translate-y-0" : "translate-y-full"
          }`}
          style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        >
          <div className="flex items-center gap-3">
            <div className="min-w-0">
              <p className="truncate text-xs text-stone">{product.name}</p>
              <p className="text-base font-bold text-primary">
                {currency} {product.price.toLocaleString()}
              </p>
            </div>
            <button
              type="button"
              onClick={handleAdd}
              className="ml-auto h-11 shrink-0 rounded-full bg-rose-gradient px-6 text-sm font-semibold text-white shadow-soft"
            >
              {added ? "Added ✓" : "Add to Cart"}
            </button>
          </div>
        </div>
      )}

      {/* Full-screen photo viewer */}
      {lightbox && n > 0 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Product photos"
          tabIndex={-1}
          autoFocus
          onKeyDown={onLightboxKey}
          onClick={() => setLightbox(false)}
          onTouchStart={(e) => {
            touchX.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            const dx = e.changedTouches[0].clientX - touchX.current;
            if (Math.abs(dx) > 50) goTo(activeImg + (dx < 0 ? 1 : -1), false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 outline-none"
        >
          <button
            type="button"
            aria-label="Close"
            onClick={() => setLightbox(false)}
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <HiX size={22} />
          </button>

          <img
            src={cldImage(images[activeImg], { w: 1600, crop: "limit", q: "auto:good" })}
            alt={product.name}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-[95vw] object-contain"
          />

          {n > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous photo"
                onClick={(e) => {
                  e.stopPropagation();
                  goTo(activeImg - 1, false);
                }}
                className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
              >
                <HiChevronLeft size={24} />
              </button>
              <button
                type="button"
                aria-label="Next photo"
                onClick={(e) => {
                  e.stopPropagation();
                  goTo(activeImg + 1, false);
                }}
                className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
              >
                <HiChevronRight size={24} />
              </button>
              <span className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white">
                {activeImg + 1} / {n}
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
};

// `key` resets the gallery, size and quantity when you open another product
const Product = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  return <ProductView key={id} id={id} />;
};

export default Product;