import { useContext, useState } from "react";
import { HiOutlineTag, HiX } from "react-icons/hi";
import { ShopContext } from "../context/ShopContext";

// "Have a coupon?" box used in the cart summary.
const CouponBox = () => {
  const { coupon, applyCoupon, removeCoupon } = useContext(ShopContext);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    if (!code.trim()) return;
    setBusy(true);
    setError("");
    const res = await applyCoupon(code);
    setBusy(false);
    if (res.success) setCode("");
    else setError(res.message || "Coupon not valid");
  };

  if (coupon) {
    return (
      <div className="mb-4 flex items-center justify-between rounded-xl border border-primary/30 bg-primaryLight px-3 py-2 text-sm">
        <span className="flex items-center gap-2 font-semibold text-primary">
          <HiOutlineTag size={16} /> {coupon.code}
          <span className="font-normal text-ink2">
            ({coupon.type === "percent" ? `${coupon.value}% off` : `${coupon.value} off`})
          </span>
        </span>
        <button onClick={removeCoupon} aria-label="Remove coupon" className="rounded-full p-1 text-stone hover:bg-white">
          <HiX size={14} />
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mb-4">
      <div className="flex gap-2">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Coupon code"
          className="yuna-input !py-2 text-sm uppercase"
        />
        <button type="submit" disabled={busy || !code.trim()} className="btn-outline-rose !px-4 !py-2 text-sm">
          {busy ? "…" : "Apply"}
        </button>
      </div>
      {error && <p className="mt-1.5 text-xs text-danger">{error}</p>}
    </form>
  );
};

export default CouponBox;