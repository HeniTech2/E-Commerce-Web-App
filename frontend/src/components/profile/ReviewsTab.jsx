import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { HiOutlineStar, HiStar } from "react-icons/hi";
import { getMyReviews } from "../../api";
import { cldImage } from "../../lib/cloudinary";

const statusChip = (status) => {
  switch (status) {
    case "approved":
      return { label: "Published", cls: "bg-success/10 text-success" };
    case "rejected":
      return { label: "Not published", cls: "bg-danger/10 text-danger" };
    default:
      return { label: "Waiting for approval", cls: "bg-warning/10 text-warning" };
  }
};

const Stars = ({ value }) => (
  <span className="flex text-primary">
    {[1, 2, 3, 4, 5].map((n) => (n <= value ? <HiStar key={n} size={15} /> : <HiOutlineStar key={n} size={15} />))}
  </span>
);

const ReviewsTab = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getMyReviews()
      .then((d) => {
        if (d.success) setReviews(d.reviews || []);
        else toast.error(d.message || "Could not load reviews");
      })
      .catch(() => toast.error("Could not connect to server"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <h1 className="font-display text-3xl font-medium text-ink md:text-4xl">My Reviews</h1>
      <p className="mb-8 mt-1 text-sm text-stone">What you've said about the products you bought.</p>

      {loading ? (
        <p className="py-10 text-center text-sm text-stone">Loading…</p>
      ) : reviews.length === 0 ? (
        <div className="rounded-3xl border border-border bg-white p-10 text-center shadow-card">
          <p className="mb-4 text-sm text-stone">You haven't reviewed anything yet. Open a product to leave a review.</p>
          <Link to="/shop" className="btn-rose !py-2.5 text-sm">Browse products</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((r) => {
            const chip = statusChip(r.status);
            return (
              <div key={r.id} className="flex gap-4 rounded-3xl border border-border bg-white p-5 shadow-card">
                {r.productImage ? (
                  <img
                    src={cldImage(r.productImage, { w: 120, h: 150, crop: "fill" })}
                    alt={r.productName}
                    loading="lazy"
                    className="h-20 w-16 shrink-0 rounded-xl bg-blush object-cover"
                  />
                ) : (
                  <div className="h-20 w-16 shrink-0 rounded-xl bg-blush" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link to={`/product/${r.productId}`} className="font-display text-base font-semibold text-ink hover:text-primary">
                      {r.productName}
                    </Link>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${chip.cls}`}>{chip.label}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <Stars value={r.rating} />
                    <span className="text-xs text-stone">
                      {new Date(r.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-ink2">{r.comment}</p>
                  {r.reply && (
                    <p className="mt-3 rounded-xl bg-blush px-3 py-2 text-xs text-ink2">
                      <span className="font-semibold text-primary">Reply from the shop: </span>
                      {r.reply}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ReviewsTab;