import { useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ShopContext, currency } from "../context/ShopContext";
import {
  HiOutlineTrash,
  HiOutlineShoppingBag,
  HiArrowRight,
  HiChevronRight,
  HiOutlineLockClosed,
} from "react-icons/hi";
import { cldImage } from "../lib/cloudinary";
import CouponBox from "../components/CouponBox";
import { SHIPPING_METHODS } from "../lib/shipping";
import { variantText } from "../lib/productMeta";

// The cart estimates delivery at the standard rate; checkout lets the customer pick.
const DELIVERY_FEE = SHIPPING_METHODS[0].fee;

const Cart = () => {
  const {
    cartItems,
    updateQty,
    removeFromCart,
    discount,
    coupon,
    // NEW: selection (only ticked lines are priced and sent to checkout)
    selectedItems,
    selectedTotal,
    selectedCount,
    allSelected,
    isSelected,
    toggleSelect,
    setAllSelected,
  } = useContext(ShopContext);
  const navigate = useNavigate();

  const handleRemove = (id, size, name) => {
    removeFromCart(id, size);
    toast.success(`${name} removed from cart`);
  };

  const handleIncrease = (id, size, qty, stock) => {
    if (stock !== undefined && stock !== null && qty + 1 > stock) {
      toast.error(`Only ${stock} in stock`);
      return;
    }
    updateQty(id, size, qty + 1);
  };

  if (cartItems.length === 0) {
    return (
      <div className="mx-auto max-w-7xl px-5 py-24 text-center">
        <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-primaryLight">
          <HiOutlineShoppingBag className="text-primary" size={34} />
        </div>
        <h1 className="mb-2 font-display text-3xl font-semibold text-ink">Your cart is empty</h1>
        <p className="mb-6 text-stone">Time to find something you'll love.</p>
        <Link to="/shop" className="btn-rose">
          Start Shopping <HiArrowRight />
        </Link>
      </div>
    );
  }

  const itemCount = cartItems.reduce((sum, i) => sum + i.qty, 0);
  const hasSelection = selectedItems.length > 0;
  const deliveryFee = hasSelection ? DELIVERY_FEE : 0; // NEW: nothing ticked, nothing to ship
  const total = selectedTotal - discount + deliveryFee;

  // NEW: remove every ticked line in one go
  const handleRemoveSelected = () => {
    selectedItems.forEach(({ id, size }) => removeFromCart(id, size));
    toast.success(`${selectedItems.length} item${selectedItems.length !== 1 ? "s" : ""} removed from cart`);
  };

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 md:px-8 md:py-10">
      <nav className="mb-4 flex items-center gap-1.5 text-xs text-stone" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-primary">Home</Link>
        <HiChevronRight size={12} />
        <span className="text-ink2">Cart</span>
      </nav>

      <h1 className="mb-8 font-display text-3xl font-medium text-ink md:text-4xl">
        Your Cart{" "}
        <span className="text-xl text-stone md:text-2xl">
          ({itemCount} item{itemCount !== 1 ? "s" : ""})
        </span>
      </h1>

      <div className="grid gap-8 lg:grid-cols-3 lg:gap-8">
        {/* Items + promo code */}
        <div className="lg:col-span-2">
          <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-card">
            {/* NEW: Select all / remove selected */}
            <div className="flex items-center justify-between gap-3 border-b border-border bg-blush/60 px-4 py-3 md:px-5">
              <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-ink2">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={(e) => setAllSelected(e.target.checked)}
                  className="h-[18px] w-[18px] cursor-pointer rounded accent-primary"
                  aria-label="Select all items"
                />
                Select all ({cartItems.length})
              </label>
              {hasSelection && (
                <button
                  type="button"
                  onClick={handleRemoveSelected}
                  className="flex items-center gap-1.5 text-xs font-semibold text-stone transition-colors hover:text-danger"
                >
                  <HiOutlineTrash size={15} /> Remove selected
                </button>
              )}
            </div>

            <div className="divide-y divide-border">
              {cartItems.map(({ id, size, qty, product: p }) => {
                const image = Array.isArray(p.image) ? p.image[0] : p.image;
                const pid = p.id || p._id;
                const checked = isSelected(id, size); // NEW
                return (
                  <div key={`${id}-${size}`} className="flex items-center gap-4 p-4 md:gap-5 md:px-5">
                    {/* NEW: tick box */}
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSelect(id, size)}
                      className="h-[18px] w-[18px] shrink-0 cursor-pointer rounded accent-primary"
                      aria-label={`Select ${p.name}`}
                    />
                    <Link
                      to={`/product/${pid}`}
                      className={`shrink-0 transition-opacity ${checked ? "" : "opacity-50"}`}
                    >
                      {image ? (
                        <img
                          src={cldImage(image, { w: 200, h: 250, crop: "fill" })}
                          alt={p.name}
                          loading="lazy"
                          className="h-20 w-16 rounded-xl bg-gradient-to-b from-blush to-blush2 object-cover md:h-24 md:w-20"
                        />
                      ) : (
                        <div className="h-20 w-16 rounded-xl bg-gradient-to-b from-blush to-blush2 md:h-24 md:w-20" />
                      )}
                    </Link>

                    <div className={`min-w-0 flex-1 transition-opacity ${checked ? "" : "opacity-50"}`}>
                      <Link
                        to={`/product/${pid}`}
                        className="line-clamp-1 font-display text-[15px] font-semibold text-ink transition-colors hover:text-primary"
                      >
                        {p.name}
                      </Link>
                      <p className="mt-0.5 text-xs capitalize text-stone">
                        {p.category}
                        {variantText(size, "Size ")}
                      </p>
                      <p className="mt-1 text-sm font-bold text-primary">
                        {currency} {p.price.toLocaleString()}
                      </p>
                    </div>

                    <div className="inline-flex items-center rounded-full border border-border bg-white">
                      <button
                        onClick={() => updateQty(id, size, qty - 1)}
                        className="h-8 w-8 rounded-l-full text-base font-semibold text-ink2 transition-colors hover:bg-blush"
                        aria-label="Decrease quantity"
                      >
                        −
                      </button>
                      <span className="w-7 text-center text-sm font-semibold text-ink">{qty}</span>
                      <button
                        onClick={() => handleIncrease(id, size, qty, p.stock)}
                        className="h-8 w-8 rounded-r-full text-base font-semibold text-ink2 transition-colors hover:bg-blush"
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>

                    <button
                      onClick={() => handleRemove(id, size, p.name)}
                      className="h-9 w-9 shrink-0 rounded-full text-stoneLight transition-colors hover:bg-blush hover:text-danger"
                      aria-label={`Remove ${p.name}`}
                    >
                      <HiOutlineTrash size={18} className="mx-auto" />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Promo code sits under the items, like the mockup */}
            <div className="border-t border-border bg-blush/60 px-4 pb-0 pt-4 md:px-5">
              <p className="mb-2 text-xs font-semibold text-ink2">Enter Promo Code</p>
              <CouponBox />
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="h-fit rounded-2xl border border-border bg-white p-6 shadow-card lg:sticky lg:top-24">
          <h2 className="mb-5 font-display text-xl font-semibold text-ink">Order Summary</h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-stone">
                Subtotal ({selectedCount} item{selectedCount !== 1 ? "s" : ""})
              </span>
              <span className="font-medium text-ink">
                {currency} {selectedTotal.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone">Shipping</span>
              <span className="font-medium text-ink">
                {currency} {deliveryFee}
              </span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-success">
                <span>Discount{coupon?.code ? ` (${coupon.code})` : ""}</span>
                <span className="font-medium">− {currency} {discount.toLocaleString()}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-border pt-4 text-base font-bold text-ink">
              <span>Total</span>
              <span className="text-primary">
                {currency} {total.toLocaleString()}
              </span>
            </div>
          </div>

          {/* NEW: checkout is disabled until at least one item is ticked */}
          <button
            onClick={() => navigate("/checkout")}
            disabled={!hasSelection}
            className="btn-rose mt-6 w-full !py-3.5 text-sm disabled:cursor-not-allowed disabled:opacity-50"
          >
            Proceed to Checkout <HiArrowRight />
          </button>
          {!hasSelection && (
            <p className="mt-2 text-center text-xs text-stone">Select at least one item to continue.</p>
          )}
          <Link
            to="/shop"
            className="mt-4 block text-center text-sm font-medium text-primary transition-colors hover:text-primaryDark"
          >
            Continue Shopping
          </Link>
          <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-stone">
            <HiOutlineLockClosed size={13} className="text-primary" /> Secure checkout · Easy returns
          </p>
        </div>
      </div>
    </div>
  );
};

export default Cart;