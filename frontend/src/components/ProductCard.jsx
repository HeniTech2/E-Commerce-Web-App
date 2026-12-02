import { useContext } from "react";
import { Link } from "react-router-dom";
import { HiHeart, HiOutlineHeart, HiStar } from "react-icons/hi";
import { toast } from "sonner";
import { ShopContext, currency } from "../context/ShopContext";
import { discountPercent } from "../lib/productMeta";
import { cldImage, cldSrcSet } from "../lib/cloudinary";

const formatCount = (n) =>
  n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k` : `${n}`;

const ProductCard = ({ product }) => {
  const { addToCart, toggleWishlist, isWishlisted, token } = useContext(ShopContext);

  const pid = product.id || product._id;
  const images = (Array.isArray(product.image) ? product.image : [product.image]).filter(Boolean);
  const [first, second] = images;

  const stockCount = product.stock ?? 99;
  const outOfStock = stockCount <= 0;
  const lowStock = stockCount > 0 && stockCount <= 5;
  const wishlisted = isWishlisted(pid);
  const discount = discountPercent(product);

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock) return;
    addToCart(pid);
    toast.success("Added to cart");
  };

  const handleWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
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
      className="group block rounded-2xl border border-border bg-white p-2.5 shadow-card transition-all duration-200 hover:-translate-y-1 hover:shadow-cardHover"
    >
      {/* Image area: soft pink background like the mockup */}
      <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-gradient-to-b from-blush to-blush2">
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
            <span className="rounded-full bg-primary px-2.5 py-1 text-[10px] font-semibold text-white shadow-soft">
              Bestseller
            </span>
          )}
          {outOfStock && (
            <span className="rounded-full bg-ink px-2.5 py-1 text-[10px] font-semibold text-white">
              Sold out
            </span>
          )}
        </div>

        {/* Wishlist heart (top-right) */}
        <button
          type="button"
          onClick={handleWishlist}
          aria-label={wishlisted ? "Remove from wishlist" : "Save to wishlist"}
          className={`absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 shadow-card backdrop-blur transition-colors ${
            wishlisted ? "text-primary" : "text-primary/70 hover:text-primary"
          }`}
        >
          {wishlisted ? <HiHeart size={17} /> : <HiOutlineHeart size={17} />}
        </button>
      </div>

      <div className="px-1 pb-0.5 pt-3">
        <h3 className="line-clamp-1 font-display text-[15px] font-semibold leading-snug text-ink transition-colors group-hover:text-primary">
          {product.name}
        </h3>

        {(product.rating > 0 || product.reviews > 0) && (
          <div className="mt-1 flex items-center gap-1">
            <HiStar className="text-warning" size={13} />
            <span className="text-xs font-semibold text-ink2">{product.rating?.toFixed(1)}</span>
            {product.reviews > 0 && (
              <span className="text-xs text-stone">({formatCount(product.reviews)})</span>
            )}
          </div>
        )}

        {/* Price row: price, old price, discount chip */}
        <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="text-[15px] font-bold text-ink">
            {currency} {product.price.toLocaleString()}
          </span>
          {discount > 0 && (
            <>
              <span className="text-xs text-stone line-through">
                {Number(product.oldPrice).toLocaleString()}
              </span>
              <span className="rounded-full bg-primaryLight px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                {discount}% OFF
              </span>
            </>
          )}
        </div>

        {lowStock && (
          <p className="mt-1 text-xs font-medium text-warning">Only {stockCount} left</p>
        )}

        {/* Add to Cart: full-width rose button, as in the mockup */}
        <button
          type="button"
          onClick={handleAddToCart}
          disabled={outOfStock}
          className="mt-3 w-full rounded-full bg-gradient-to-r from-[#E07A9F] to-primary py-2 text-xs font-semibold text-white shadow-soft transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
        >
          {outOfStock ? "Sold Out" : "Add to Cart"}
        </button>
      </div>
    </Link>
  );
};

export default ProductCard;