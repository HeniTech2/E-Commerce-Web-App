import { useContext, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  HiOutlineAdjustments,
  HiOutlineX,
  HiOutlineViewGrid,
  HiOutlineViewList,
  HiStar,
  HiChevronLeft,
  HiChevronRight,
  HiChevronRight as HiCrumb,
  HiArrowRight, // NEW
} from "react-icons/hi";
import { ShopContext, currency, stockStatus } from "../context/ShopContext";
import { useStorefrontTheme, SF_DEFAULTS } from "../context/StorefrontThemeContext";
import ProductCard from "../components/ProductCard";
import { cldImage } from "../lib/cloudinary";
import { discountPercent, isCssColor, sortSizes } from "../lib/productMeta";

const PAGE_SIZE = 12;

// Build a compact page list: 1 2 3 … 10
const getPages = (total, current) => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set([1, 2, current - 1, current, current + 1, total - 1, total]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push("…");
    out.push(p);
  });
  return out;
};

const firstImage = (p) =>
  p ? (Array.isArray(p.image) ? p.image[0] : p.image) : undefined;

const Shop = () => {
  const { products, categories, addToCart } = useContext(ShopContext);
  const sf = useStorefrontTheme();
  const t = { ...SF_DEFAULTS, ...sf };

  const [params, setParams] = useSearchParams();
  const activeCat = params.get("cat") || "";
  const query = params.get("q") || "";
  const [sort, setSort] = useState("default");
  // The price slider fits the real catalogue: its top is the dearest product, rounded up to 50.
  const priceCap = useMemo(() => {
    const top = Math.max(0, ...products.map((p) => Number(p.price) || 0));
    return Math.max(100, Math.ceil(top / 50) * 50);
  }, [products]);
  const [priceLimit, setPriceMax] = useState(null); // null = no limit chosen
  const priceMax = priceLimit === null ? priceCap : Math.min(priceLimit, priceCap);
  const [minRating, setMinRating] = useState(0);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [colorSel, setColorSel] = useState([]);
  const [sizeSel, setSizeSel] = useState([]);
  const [brandSel, setBrandSel] = useState([]);
  const [view, setView] = useState("grid");
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Page resets automatically whenever any filter changes
  const filterKey = JSON.stringify([activeCat, query, sort, priceMax, minRating, inStockOnly, colorSel, sizeSel, brandSel]);
  const [pageState, setPageState] = useState({ key: "", page: 1 });
  const page = pageState.key === filterKey ? pageState.page : 1;
  const setPage = (p) => {
    setPageState({ key: filterKey, page: p });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const filtered = useMemo(() => {
    let list = [...products];
    if (activeCat) list = list.filter((p) => p.category === activeCat);
    if (query) list = list.filter((p) => p.name.toLowerCase().includes(query.toLowerCase()));
    list = list.filter((p) => p.price <= priceMax);
    if (minRating > 0) list = list.filter((p) => p.rating >= minRating);
    if (inStockOnly) list = list.filter((p) => (p.stock ?? 99) > 0);
    if (colorSel.length)
      list = list.filter((p) => (p.colors || []).some((c) => colorSel.includes(c.toLowerCase())));
    if (sizeSel.length)
      list = list.filter((p) => (p.sizes || []).some((z) => sizeSel.includes(String(z))));
    if (brandSel.length)
      list = list.filter((p) => p.brand && brandSel.includes(p.brand.toLowerCase()));
    if (sort === "low") list.sort((a, b) => a.price - b.price);
    if (sort === "high") list.sort((a, b) => b.price - a.price);
    if (sort === "rating") list.sort((a, b) => b.rating - a.rating);
    return list;
  }, [products, activeCat, query, sort, priceMax, minRating, inStockOnly, colorSel, sizeSel, brandSel]);

  const categoryCounts = useMemo(() => {
    const counts = {};
    products.forEach((p) => {
      counts[p.category] = (counts[p.category] || 0) + 1;
    });
    return counts;
  }, [products]);

  // Colour / size / brand options come from the products themselves
  const filterOptions = useMemo(() => {
    const colors = new Map();
    const sizes = new Set();
    const brands = new Map();
    products.forEach((p) => {
      (p.colors || []).forEach((c) => colors.set(c.toLowerCase(), c));
      (p.sizes || []).forEach((z) => sizes.add(String(z)));
      if (p.brand) brands.set(p.brand.toLowerCase(), p.brand);
    });
    return {
      colors: [...colors.entries()],
      sizes: sortSizes([...sizes]),
      brands: [...brands.entries()].sort((a, b) => a[1].localeCompare(b[1])),
    };
  }, [products]);

  const toggleIn = (setter, value) =>
    setter((list) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]));

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const startItem = filtered.length ? (currentPage - 1) * PAGE_SIZE + 1 : 0;
  const endItem = Math.min(currentPage * PAGE_SIZE, filtered.length);

  const setCat = (cat) => {
    const next = new URLSearchParams(params);
    if (cat) next.set("cat", cat);
    else next.delete("cat");
    next.delete("q");
    setParams(next);
  };

  const resetFilters = () => {
    setPriceMax(null);
    setMinRating(0);
    setInStockOnly(false);
    setColorSel([]);
    setSizeSel([]);
    setBrandSel([]);
    setSort("default");
    if (activeCat) setCat("");
  };

  const activeFilterCount =
    (activeCat ? 1 : 0) +
    (priceMax < priceCap ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    (inStockOnly ? 1 : 0) +
    colorSel.length +
    sizeSel.length +
    brandSel.length;

  const activeCatLabel = categories.find((c) => c.id === activeCat)?.label;
  const bannerImage = t.shopBannerUrl || firstImage(products[2]) || firstImage(products[0]);

  const checkbox = (checked) => (
    <span
      className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-md border transition-colors ${
        checked ? "border-primary bg-primary" : "border-border bg-white"
      }`}
    >
      {checked && (
        <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
          <path d="M2.5 6.2l2.4 2.4 4.6-5" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </span>
  );

  // Plain function (not a component) so inputs keep focus while dragging
  const renderFilters = () => (
    <>
      <div className="mb-5 flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold text-ink">Filters</h2>
        {activeFilterCount > 0 && (
          <button onClick={resetFilters} className="text-xs font-semibold text-primary hover:underline">
            Clear All
          </button>
        )}
      </div>

      <div className="mb-6">
        <h3 className="mb-3 text-sm font-semibold text-ink">Category</h3>
        <ul className="space-y-1">
          {categories.map((c) => {
            const checked = activeCat === c.id;
            return (
              <li key={c.id}>
                <button
                  onClick={() => setCat(checked ? "" : c.id)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm transition-colors ${
                    checked ? "text-primary font-medium" : "text-ink2 hover:bg-blush"
                  }`}
                >
                  {checkbox(checked)}
                  <span className="flex-1">{c.label}</span>
                  <span className="text-xs text-stone">({categoryCounts[c.id] || 0})</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="mb-6 border-t border-border pt-5">
        <h3 className="mb-3 text-sm font-semibold text-ink">Price Range</h3>
        <input
          type="range"
          min="0"
          max={priceCap}
          step="10"
          value={priceMax}
          onChange={(e) => setPriceMax(Number(e.target.value))}
          className="w-full accent-primary"
        />
        <div className="mt-1 flex justify-between text-xs text-stone">
          <span>{currency} 0</span>
          <span className="font-semibold text-primary">
            {currency} {priceMax.toLocaleString()}
          </span>
        </div>
      </div>

      {filterOptions.colors.length > 0 && (
        <div className="mb-6 border-t border-border pt-5">
          <h3 className="mb-3 text-sm font-semibold text-ink">Color</h3>
          <div className="flex flex-wrap gap-2">
            {filterOptions.colors.map(([key, label]) => {
              const on = colorSel.includes(key);
              return isCssColor(label) ? (
                <button
                  key={key}
                  type="button"
                  title={label}
                  aria-label={label}
                  aria-pressed={on}
                  onClick={() => toggleIn(setColorSel, key)}
                  className={`h-7 w-7 rounded-full border shadow-soft transition-all ${
                    on ? "border-primary ring-2 ring-primary ring-offset-2" : "border-border"
                  }`}
                  style={{ backgroundColor: label }}
                />
              ) : (
                <button
                  key={key}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleIn(setColorSel, key)}
                  className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                    on ? "border-primary bg-primaryLight text-primary" : "border-border bg-white text-ink2 hover:border-primary"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {filterOptions.sizes.length > 0 && (
        <div className="mb-6 border-t border-border pt-5">
          <h3 className="mb-3 text-sm font-semibold text-ink">Size</h3>
          <div className="flex flex-wrap gap-2">
            {filterOptions.sizes.map((z) => {
              const on = sizeSel.includes(z);
              return (
                <button
                  key={z}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleIn(setSizeSel, z)}
                  className={`min-w-[2.25rem] rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                    on ? "border-primary bg-primaryLight text-primary" : "border-border bg-white text-ink2 hover:border-primary"
                  }`}
                >
                  {z}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {filterOptions.brands.length > 0 && (
        <div className="mb-6 border-t border-border pt-5">
          <h3 className="mb-3 text-sm font-semibold text-ink">Brand</h3>
          <ul className="space-y-1">
            {filterOptions.brands.map(([key, label]) => {
              const on = brandSel.includes(key);
              return (
                <li key={key}>
                  <button
                    type="button"
                    onClick={() => toggleIn(setBrandSel, key)}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm transition-colors ${
                      on ? "text-primary font-medium" : "text-ink2 hover:bg-blush"
                    }`}
                  >
                    {checkbox(on)}
                    {label}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="mb-6 border-t border-border pt-5">
        <h3 className="mb-3 text-sm font-semibold text-ink">Minimum rating</h3>
        <div className="flex flex-col gap-1">
          {[4.5, 4, 3].map((r) => (
            <button
              key={r}
              onClick={() => setMinRating(minRating === r ? 0 : r)}
              className={`flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm transition-colors ${
                minRating === r ? "text-primary font-medium" : "text-ink2 hover:bg-blush"
              }`}
            >
              {checkbox(minRating === r)}
              <HiStar className="text-warning" size={14} />
              {r}+ & up
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-border pt-5">
        <h3 className="mb-3 text-sm font-semibold text-ink">Availability</h3>
        <button
          onClick={() => setInStockOnly(!inStockOnly)}
          className={`flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm transition-colors ${
            inStockOnly ? "text-primary font-medium" : "text-ink2 hover:bg-blush"
          }`}
        >
          {checkbox(inStockOnly)}
          In stock only
        </button>
      </div>
    </>
  );

  const chip =
    "flex items-center gap-1.5 bg-primaryLight text-primary text-xs font-medium px-3 py-1.5 rounded-full";

  return (
    <div className="mx-auto max-w-7xl px-5 py-6 md:px-8 md:py-8">
      {/* Banner */}
      <div className="relative mb-8 overflow-hidden rounded-3xl border border-border bg-blush-gradient shadow-card">
        {bannerImage && (
          <img
            src={cldImage(bannerImage, { w: 1000, h: 320, crop: "fill" })}
            alt=""
            fetchPriority="high"
            className="absolute inset-y-0 right-0 hidden h-full w-3/5 object-cover md:block md:[mask-image:linear-gradient(to_right,transparent,black_40%)]"
          />
        )}
        <div className="relative z-10 px-7 py-9 md:px-12 md:py-12">
          <nav className="mb-3 flex items-center gap-1.5 text-xs text-stone" aria-label="Breadcrumb">
            <Link to="/" className="hover:text-primary">Home</Link>
            <HiCrumb size={12} />
            <span className="text-ink2">Shop</span>
          </nav>
          <h1 className="font-display text-3xl font-medium text-ink md:text-5xl">
            {query
              ? `Results for "${query}"`
              : activeCatLabel || "Shop Our Collection"}
          </h1>
          <p className="mt-2 text-sm text-ink2 md:text-base">
            {query || activeCatLabel
              ? `${filtered.length} item${filtered.length !== 1 ? "s" : ""} found`
              : "Find your perfect style."}
          </p>
          {/* NEW: like the mockup, a button that jumps down to the products */}
          {!query && !activeCatLabel && (
            <button
              type="button"
              onClick={() => document.getElementById("shop-products")?.scrollIntoView({ behavior: "smooth", block: "start" })}
              className="btn-rose mt-5 !px-6 !py-2.5 text-sm"
            >
              Explore Collection <HiArrowRight size={16} />
            </button>
          )}
        </div>
      </div>

      <div id="shop-products" className="flex scroll-mt-24 gap-8">
        {/* Desktop sidebar */}
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto rounded-2xl border border-border bg-white p-5 shadow-card [scrollbar-width:thin]">
            {renderFilters()}
          </div>
        </aside>

        {/* Mobile filter drawer */}
        {filtersOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div className="absolute inset-0 bg-ink/40" onClick={() => setFiltersOpen(false)} />
            <div className="absolute right-0 top-0 h-full w-80 max-w-[85%] overflow-y-auto bg-white p-5 shadow-dropdown">
              <div className="mb-2 flex justify-end">
                <button onClick={() => setFiltersOpen(false)} aria-label="Close filters">
                  <HiOutlineX size={22} />
                </button>
              </div>
              {renderFilters()}
            </div>
          </div>
        )}

        {/* Results */}
        <div className="min-w-0 flex-1">
          {/* Toolbar */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-stone">
              Showing{" "}
              <span className="font-semibold text-ink">
                {startItem}–{endItem}
              </span>{" "}
              of <span className="font-semibold text-ink">{filtered.length}</span> product
              {filtered.length !== 1 ? "s" : ""}
            </p>

            <div className="flex items-center gap-2.5">
              <label className="hidden text-sm text-stone sm:block" htmlFor="sort">
                Sort by:
              </label>
              <select
                id="sort"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="rounded-full border border-border bg-white px-4 py-2 text-sm font-medium text-ink shadow-card focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="default">Popularity</option>
                <option value="low">Price: Low to high</option>
                <option value="high">Price: High to low</option>
                <option value="rating">Top rated</option>
              </select>

              <div className="hidden items-center overflow-hidden rounded-full border border-border bg-white shadow-card sm:flex">
                <button
                  onClick={() => setView("grid")}
                  className={`p-2.5 transition-colors ${view === "grid" ? "bg-primaryLight text-primary" : "text-stone hover:bg-blush"}`}
                  aria-label="Grid view"
                >
                  <HiOutlineViewGrid size={18} />
                </button>
                <button
                  onClick={() => setView("list")}
                  className={`p-2.5 transition-colors ${view === "list" ? "bg-primaryLight text-primary" : "text-stone hover:bg-blush"}`}
                  aria-label="List view"
                >
                  <HiOutlineViewList size={18} />
                </button>
              </div>

              <button
                onClick={() => setFiltersOpen(true)}
                className="flex items-center gap-2 rounded-full border border-border bg-white px-4 py-2 text-sm font-medium shadow-card lg:hidden"
              >
                <HiOutlineAdjustments size={18} />
                Filters
                {activeFilterCount > 0 && (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Active filter chips */}
          {activeFilterCount > 0 && (
            <div className="mb-5 flex flex-wrap gap-2">
              {activeCat && (
                <span className={chip}>
                  {activeCatLabel}
                  <HiOutlineX className="cursor-pointer" size={14} onClick={() => setCat("")} />
                </span>
              )}
              {priceMax < priceCap && (
                <span className={chip}>
                  Under {currency} {priceMax.toLocaleString()}
                  <HiOutlineX className="cursor-pointer" size={14} onClick={() => setPriceMax(null)} />
                </span>
              )}
              {minRating > 0 && (
                <span className={chip}>
                  {minRating}+ stars
                  <HiOutlineX className="cursor-pointer" size={14} onClick={() => setMinRating(0)} />
                </span>
              )}
              {inStockOnly && (
                <span className={chip}>
                  In stock only
                  <HiOutlineX className="cursor-pointer" size={14} onClick={() => setInStockOnly(false)} />
                </span>
              )}
              {colorSel.map((c) => (
                <span key={`c-${c}`} className={`${chip} capitalize`}>
                  {c}
                  <HiOutlineX className="cursor-pointer" size={14} onClick={() => toggleIn(setColorSel, c)} />
                </span>
              ))}
              {sizeSel.map((z) => (
                <span key={`s-${z}`} className={chip}>
                  Size {z}
                  <HiOutlineX className="cursor-pointer" size={14} onClick={() => toggleIn(setSizeSel, z)} />
                </span>
              ))}
              {brandSel.map((b) => (
                <span key={`b-${b}`} className={`${chip} capitalize`}>
                  {b}
                  <HiOutlineX className="cursor-pointer" size={14} onClick={() => toggleIn(setBrandSel, b)} />
                </span>
              ))}
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-border bg-white py-20 text-center shadow-card">
              <p className="font-display text-lg font-semibold text-ink">No products match your filters</p>
              <p className="mt-1 text-sm text-stone">Try adjusting price, colour, size, brand or category.</p>
              <button onClick={resetFilters} className="btn-rose mt-5 !py-2 text-sm">
                Reset filters
              </button>
            </div>
          ) : view === "grid" ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-3 md:gap-x-5 xl:grid-cols-4">
              {pageItems.map((p) => (
                <ProductCard key={p.id || p._id} product={p} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {pageItems.map((p) => {
                const pid = p.id || p._id;
                const stock = stockStatus(p.stock ?? 99);
                const img = firstImage(p);
                const out = (p.stock ?? 99) <= 0;
                const discount = discountPercent(p);
                return (
                  <div
                    key={pid}
                    className="flex gap-4 rounded-2xl border border-border bg-white p-3 shadow-card transition-all duration-200 hover:shadow-cardHover"
                  >
                    <Link
                      to={`/product/${pid}`}
                      className="relative h-36 w-28 shrink-0 overflow-hidden rounded-xl bg-gradient-to-b from-blush to-blush2 sm:h-40 sm:w-32"
                    >
                      {img && (
                        <img
                          src={cldImage(img, { w: 260, h: 325, crop: "fill" })}
                          alt={p.name}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      )}
                      {p.bestseller && (
                        <span className="absolute left-1.5 top-1.5 rounded-full bg-primary px-2 py-0.5 text-[9px] font-semibold text-white shadow-soft">
                          Bestseller
                        </span>
                      )}
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <Link to={`/product/${pid}`}>
                        <h3 className="line-clamp-1 font-display text-base font-semibold text-ink transition-colors hover:text-primary">
                          {p.name}
                        </h3>
                      </Link>
                      <p className="mt-0.5 text-xs capitalize text-stone">{p.category}</p>

                      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                        {(p.rating > 0 || p.reviews > 0) && (
                          <div className="flex items-center gap-1 text-stone">
                            <HiStar className="text-warning" size={14} />
                            <span className="font-semibold text-ink2">{Number(p.rating).toFixed(1)}</span>
                            <span>({p.reviews})</span>
                          </div>
                        )}
                        <div className={`flex items-center gap-1.5 font-medium ${stock.text}`}>
                          <span className={`stock-dot ${stock.dot}`}></span>
                          {stock.label}
                        </div>
                      </div>

                      <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span className="text-base font-bold text-ink">
                          {currency} {p.price.toLocaleString()}
                        </span>
                        {discount > 0 && (
                          <>
                            <span className="text-xs text-stone line-through">
                              {Number(p.oldPrice).toLocaleString()}
                            </span>
                            <span className="rounded-full bg-primaryLight px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                              {discount}% OFF
                            </span>
                          </>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          if (out) return;
                          addToCart(pid);
                          toast.success("Added to cart");
                        }}
                        disabled={out}
                        className="mt-auto w-fit rounded-full bg-rose-gradient px-6 py-2 text-xs font-semibold text-white shadow-soft transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
                      >
                        {out ? "Sold Out" : "Add to Cart"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <nav className="mt-10 flex items-center justify-center gap-1.5" aria-label="Pagination">
              <button
                onClick={() => setPage(currentPage - 1)}
                disabled={currentPage === 1}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-white text-ink2 transition-colors hover:bg-blush disabled:opacity-40"
                aria-label="Previous page"
              >
                <HiChevronLeft size={16} />
              </button>
              {getPages(totalPages, currentPage).map((p, i) =>
                p === "…" ? (
                  <span key={`gap-${i}`} className="px-1 text-stone">…</span>
                ) : (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={`h-9 min-w-[2.25rem] rounded-full px-3 text-sm font-medium transition-colors ${
                      p === currentPage
                        ? "bg-primary text-white shadow-soft"
                        : "border border-border bg-white text-ink2 hover:bg-blush"
                    }`}
                  >
                    {p}
                  </button>
                )
              )}
              <button
                onClick={() => setPage(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-white text-ink2 transition-colors hover:bg-blush disabled:opacity-40"
                aria-label="Next page"
              >
                <HiChevronRight size={16} />
              </button>
            </nav>
          )}
        </div>
      </div>
    </div>
  );
};

export default Shop;