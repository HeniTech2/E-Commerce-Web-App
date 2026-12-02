import { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { HiStar } from "react-icons/hi";
import { ShopContext } from "../context/ShopContext";
import { addReview, getProductReviews } from "../api";

const Stars = ({ value, size = 16, onPick }) => (
  <span className="inline-flex">
    {[1, 2, 3, 4, 5].map((n) => (
      <button
        key={n}
        type="button"
        disabled={!onPick}
        onClick={() => onPick?.(n)}
        aria-label={`${n} star${n > 1 ? "s" : ""}`}
        className={onPick ? "cursor-pointer" : "cursor-default"}
      >
        <HiStar size={size} className={n <= Math.round(value) ? "text-primary" : "text-stoneLight/50"} />
      </button>
    ))}
  </span>
);

const ProductReviews = ({ product }) => {
  const { token } = useContext(ShopContext);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    let alive = true;
    getProductReviews(product.id)
      .then((d) => alive && d.success && setReviews(d.reviews))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [product.id]);

  const submit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return toast.error("Please write a short review");
    setSending(true);
    const d = await addReview(product.id, rating, comment);
    setSending(false);
    if (d.success) {
      setSent(true);
      setComment("");
      toast.success(d.message);
    } else toast.error(d.message || "Could not send your review");
  };

  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : product.rating || 0;

  return (
    <div className="space-y-6">
      {(reviews.length > 0 || product.rating > 0) && (
        <div className="flex items-center gap-4 rounded-2xl border border-border bg-white p-5 shadow-card">
          <span className="font-display text-4xl font-semibold text-ink">{avg.toFixed(1)}</span>
          <div>
            <Stars value={avg} size={18} />
            <p className="mt-1 text-xs text-stone">
              Based on {(reviews.length || product.reviews || 0).toLocaleString()} review{(reviews.length || product.reviews) === 1 ? "" : "s"}
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-stone">Loading reviews…</p>
      ) : reviews.length === 0 ? (
        <p className="text-stone">No reviews yet — be the first to share your thoughts.</p>
      ) : (
        <ul className="space-y-3">
          {reviews.map((r) => (
            <li key={r.id} className="rounded-2xl border border-border bg-white p-4 shadow-card">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-ink">{r.userName}</span>
                <span className="text-xs text-stone">{new Date(r.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
              </div>
              <Stars value={r.rating} size={14} />
              <p className="mt-2 whitespace-pre-line text-sm text-ink2">{r.comment}</p>
              {r.reply && (
                <p className="mt-3 rounded-xl bg-blush px-3 py-2 text-sm text-ink2">
                  <span className="font-semibold text-primary">Yuna: </span>{r.reply}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="rounded-2xl border border-border bg-white p-5 shadow-card">
        <h3 className="mb-3 font-display text-lg font-semibold text-ink">Write a review</h3>
        {!token ? (
          <p className="text-sm text-stone">
            <Link to="/login" className="font-semibold text-primary underline">Sign in</Link> to review this product.
          </p>
        ) : sent ? (
          <p className="text-sm text-success">Thank you! Your review will appear once it is approved.</p>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <Stars value={rating} size={26} onPick={setRating} />
            <textarea rows={3} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="What did you think?" className="yuna-input" maxLength={1000} />
            <button type="submit" disabled={sending} className="btn-rose !py-2.5 text-sm">{sending ? "Sending…" : "Submit review"}</button>
          </form>
        )}
      </div>
    </div>
  );
};

export default ProductReviews;