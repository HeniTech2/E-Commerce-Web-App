import { useContext } from "react";
import { Link } from "react-router-dom";
import {
  HiHeart,
  HiOutlineHeart,
  HiOutlineShoppingBag,
  HiStar,
} from "react-icons/hi";
import { toast } from "sonner";
import { ShopContext, currency, stockStatus } from "../context/ShopContext";
import { discountPercent } from "../lib/productMeta";
import { cldImage, cldSrcSet } from "../lib/cloudinary";

// Buttons are always visible on touch screens, and appear on hover on desktop.
const hoverReveal =
  "opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus-visible:opacity-100";

const formatCount = (n) =>
  n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k` : `${n}`;

const ProductCard = ({ product }) => {
  const { addToCart, toggleWishlist, isWishlisted, token } =
    useContext(ShopContext);

  const pid = product.id || product._id;
  const images = (Array.isArray(product.image) ? product.image : [product.image]).filter(Boolean);
  const [first, second] = images;

  const stockCount = product.stock ?? 99;
  const stock = stockStatus(stockCount);
  const outOfStock = stockCount <= 0;
  const lowStock = stockCount > 0 && stockCount <= 5;
  const wishlisted = isWishlisted(pid);

  const handleQuickAdd = (e) => {
    e.preventDefault();
    if (outOfStock) return;
    addToCart(pid);
    toast.success("Added to cart");
  };

  const handleWishlist = (e) => {
    e.preventDefault();
    if (!token) {
      toast.error("Sign in to save items");
      return;
    }
    toggleWishlist(pid);
    toast.success(wishlisted ? "Removed from wishlist" : "Saved to wishlist");
  };

  const imgSizes = "(min-width: 1024px) 25vw, 50vw";

  return (
    <Link
      to={`/product/${pid}`}
      className="group block rounded-2xl bg-white border border-border p-2 shadow-card transition-all duration-200 hover:-translate-y-1 hover:shadow-cardHover"
    >
      <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-blush">
        {first && (
          <img
            src={cldImage(first, { w: 500, h: 625, crop: "fill" })}
            srcSet={cldSrcSet(first, [320, 500, 700], { h: undefined })}
            sizes={imgSizes}
            alt={product.name}
            loading="lazy"
            className={`absolute inset-0 h-full w-full object-cover transition-transform duration-700 ${
              second ? "" : "group-hover:scale-105"
            }`}
          />
        )}

        {/* Second photo appears on hover (desktop) */}
        {second && (
          <img
            src={cldImage(second, { w: 500, h: 625, crop: "fill" })}
            srcSet={cldSrcSet(second, [320, 500, 700])}
            sizes={imgSizes}
            alt=""
            loading="lazy"
            className="absolute inset-0 hidden h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100 [@media(hover:hover)]:block"
          />
        )}

        {outOfStock && <div className="absolute inset-0 bg-white/50" />}

        {/* Badges (top-left) */}
        <div className="absolute left-2.5 top-2.5 flex flex-col items-start gap-1.5">
          {product.bestseller && (
            <span className="rounded-full bg-primary px-2.5 py-1 text-[11px] font-semibold text-white shadow-soft">
              Bestseller
            </span>
          )}
          {discountPercent(product) > 0 && !outOfStock && (
            <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-primary shadow-soft">
              {discountPercent(product)}% OFF
            </span>
          )}
          {outOfStock && (
            <span className="rounded-full bg-ink px-2.5 py-1 text-[11px] font-semibold text-white">
              Sold out
            </span>
          )}
        </div>

        {/* Wishlist (top-right) */}
        <button
          type="button"
          onClick={handleWishlist}
          aria-label={wishlisted ? "Remove from wishlist" : "Save to wishlist"}
          className={`absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 shadow-card backdrop-blur transition-colors ${
            wishlisted ? "text-primary" : "text-ink2 hover:text-primary"
          }`}
        >
          {wishlisted ? <HiHeart size={17} /> : <HiOutlineHeart size={17} />}
        </button>

        {/* Quick add (bottom-right) */}
        {!outOfStock && (
          <button
            type="button"
            onClick={handleQuickAdd}
            aria-label="Quick add to cart"
            className={`absolute bottom-2.5 right-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-white text-primary shadow-cardHover transition-all hover:bg-primary hover:text-white ${hoverReveal}`}
          >
            <HiOutlineShoppingBag size={18} />
          </button>
        )}
      </div>

      <div className="px-1.5 pb-1.5 pt-3">
        <h3 className="font-display text-[15px] font-semibold leading-snug text-ink transition-colors group-hover:text-primary line-clamp-1">
          {product.name}
        </h3>

        {(product.rating > 0 || product.reviews > 0) && (
          <div className="mt-1 flex items-center gap-1">
            <HiStar className="text-warning" size={13} />
            <span className="text-xs font-semibold text-ink2">
              {product.rating?.toFixed(1)}
            </span>
            {product.reviews > 0 && (
              <span className="text-xs text-stone">({formatCount(product.reviews)})</span>
            )}
          </div>
        )}

        <div className="mt-1.5 flex items-center justify-between gap-2">
          <span className="flex items-baseline gap-1.5">
            <span className="text-[15px] font-bold text-primary">
              {currency} {product.price.toLocaleString()}
            </span>
            {discountPercent(product) > 0 && (
              <span className="text-xs text-stone line-through">
                {product.oldPrice.toLocaleString()}
              </span>
            )}
          </span>
          <span className="truncate text-xs capitalize text-stone">
            {product.category}
          </span>
        </div>

        {lowStock && (
          <p className={`mt-1 text-xs font-medium ${stock.text}`}>{stock.label}</p>
        )}
      </div>
    </Link>
  );
};

export default ProductCard;