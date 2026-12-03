import { useContext, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { HiOutlineHeart, HiArrowRight, HiOutlineShoppingBag } from "react-icons/hi";
import { ShopContext } from "../context/ShopContext";
import ProductCard from "../components/ProductCard";

const Wishlist = () => {
  const { wishlist, products, token, toggleWishlist, addToCart } = useContext(ShopContext);
  const [clearing, setClearing] = useState(false);
  const [addingAll, setAddingAll] = useState(false); // NEW

  if (!token) {
    return (
      <div className="mx-auto max-w-7xl px-5 py-24 text-center">
        <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-primaryLight">
          <HiOutlineHeart className="text-primary" size={34} />
        </div>
        <h1 className="mb-2 font-display text-3xl font-semibold text-ink">Sign in to view your wishlist</h1>
        <p className="mb-6 text-stone">Save items you love and come back to them anytime.</p>
        <Link to="/login" className="btn-rose">
          Sign in <HiArrowRight />
        </Link>
      </div>
    );
  }

  const wishlistProducts = products.filter((p) => wishlist.includes(p.id || p._id));

  if (wishlistProducts.length === 0) {
    return (
      <div className="mx-auto max-w-7xl px-5 py-24 text-center">
        <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-primaryLight">
          <HiOutlineHeart className="text-primary" size={34} />
        </div>
        <h1 className="mb-2 font-display text-3xl font-semibold text-ink">Your wishlist is empty</h1>
        <p className="mb-6 text-stone">Tap the heart on any product to save it here.</p>
        <Link to="/shop" className="btn-rose">
          Browse products <HiArrowRight />
        </Link>
      </div>
    );
  }

  const busy = clearing || addingAll;

  // Removes the saved items one by one (the API only has a toggle).
  const clearAll = async () => {
    if (busy) return;
    setClearing(true);
    for (const p of wishlistProducts) {
      await toggleWishlist(p.id || p._id);
    }
    setClearing(false);
    toast.success("Wishlist cleared");
  };

  // NEW: adds every in-stock wishlist item to the cart (same as the card's "Add to Cart").
  const addAllToCart = async () => {
    if (busy) return;

    const available = wishlistProducts.filter((p) => (p.stock ?? 99) > 0);
    const skipped = wishlistProducts.length - available.length;

    if (available.length === 0) {
      toast.error("All items in your wishlist are out of stock");
      return;
    }

    setAddingAll(true);
    try {
      for (const p of available) {
        await addToCart(p.id || p._id);
      }
      toast.success(
        skipped > 0
          ? `${available.length} item(s) added to cart · ${skipped} out of stock skipped`
          : `${available.length} item(s) added to cart`
      );
    } catch (e) {
      console.error("Add all to cart failed", e);
      toast.error("Could not add all items. Please try again.");
    } finally {
      setAddingAll(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-5 py-8 md:px-8 md:py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-3xl font-medium text-ink md:text-4xl">
          My Wishlist{" "}
          <span className="text-xl text-stone md:text-2xl">({wishlistProducts.length})</span>
        </h1>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={clearAll}
            disabled={busy}
            className="rounded-full border border-border bg-white px-4 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primaryLight disabled:opacity-60"
          >
            {clearing ? "Clearing…" : "Clear All"}
          </button>

          {/* NEW: Add All to Cart */}
          <button
            type="button"
            onClick={addAllToCart}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            <HiOutlineShoppingBag size={14} />
            {addingAll ? "Adding…" : "Add All to Cart"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-5 gap-y-6 md:grid-cols-3 lg:grid-cols-4">
        {wishlistProducts.map((p) => (
          <ProductCard key={p.id || p._id} product={p} />
        ))}
      </div>
    </div>
  );
};

export default Wishlist;