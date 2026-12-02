import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { HiStar, HiOutlineCheck, HiOutlineX, HiOutlineTrash, HiOutlineReply } from "react-icons/hi";
import { getAllReviews, setReviewStatus, replyToReview, removeReview } from "../../api";
import { cldImage } from "../../lib/cloudinary";
import { PageHeader, Pill, Empty, Loading, fmtDate } from "../components/AdminUI";

const TABS = ["pending", "approved", "rejected", "all"];
const TONE = { pending: "amber", approved: "green", rejected: "red" };

const Stars = ({ value }) => (
  <span className="inline-flex">
    {[1, 2, 3, 4, 5].map((n) => (
      <HiStar key={n} size={15} className={n <= value ? "text-primary" : "text-stoneLight/50"} />
    ))}
  </span>
);

const Reviews = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("pending");
  const [replying, setReplying] = useState(null); // review id
  const [draft, setDraft] = useState("");

  const load = useCallback(async () => {
    const d = await getAllReviews();
    if (d.success) setItems(d.reviews);
    else toast.error(d.message || "Could not load reviews");
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(() => {
    const c = { all: items.length, pending: 0, approved: 0, rejected: 0 };
    items.forEach((r) => (c[r.status] += 1));
    return c;
  }, [items]);

  const setStatus = async (r, status) => {
    const d = await setReviewStatus(r.id, status);
    if (d.success) {
      setItems((prev) => prev.map((x) => (x.id === r.id ? { ...x, status } : x)));
      toast.success(`Review ${status}`);
    } else toast.error(d.message || "Could not update");
  };

  const saveReply = async (r) => {
    const d = await replyToReview(r.id, draft);
    if (d.success) {
      setItems((prev) => prev.map((x) => (x.id === r.id ? { ...x, reply: draft.trim() || null } : x)));
      setReplying(null);
      toast.success("Reply saved");
    } else toast.error(d.message || "Could not save reply");
  };

  const remove = async (r) => {
    if (!window.confirm("Delete this review?")) return;
    const d = await removeReview(r.id);
    if (d.success) setItems((prev) => prev.filter((x) => x.id !== r.id));
    else toast.error(d.message || "Could not delete");
  };

  const shown = items.filter((r) => tab === "all" || r.status === tab);

  if (loading) return <Loading label="Loading reviews…" />;

  return (
    <div className="p-4 md:p-8">
      <PageHeader title="Reviews" subtitle="Approve customer reviews before they appear on product pages." />

      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium capitalize transition-colors ${
              tab === t ? "border-primary bg-primary text-white" : "border-border bg-white text-ink2 hover:bg-blush"
            }`}
          >
            {t} ({counts[t]})
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <Empty>No {tab === "all" ? "" : tab} reviews.</Empty>
      ) : (
        <div className="space-y-3">
          {shown.map((r) => (
            <div key={r.id} className="adm-card p-4">
              <div className="flex flex-wrap items-start gap-4">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-blush">
                  {r.productImage && <img src={cldImage(r.productImage, { w: 120, h: 120, crop: "fill" })} alt="" className="h-full w-full object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-ink">{r.userName}</p>
                    <Stars value={r.rating} />
                    <Pill tone={TONE[r.status]}>{r.status}</Pill>
                    <span className="text-xs text-stone">{fmtDate(r.createdAt)}</span>
                  </div>
                  <p className="text-xs text-stone">on {r.productName}</p>
                  <p className="mt-2 whitespace-pre-line text-sm text-ink2">{r.comment}</p>

                  {r.reply && replying !== r.id && (
                    <p className="mt-3 rounded-xl bg-blush px-3 py-2 text-sm text-ink2">
                      <span className="font-semibold text-primary">Yuna replied: </span>{r.reply}
                    </p>
                  )}

                  {replying === r.id && (
                    <div className="mt-3">
                      <textarea rows={2} className="yuna-input" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Write a public reply…" />
                      <div className="mt-2 flex gap-2">
                        <button onClick={() => saveReply(r)} className="btn-rose !px-4 !py-1.5 text-xs">Save reply</button>
                        <button onClick={() => setReplying(null)} className="btn-outline-rose !px-4 !py-1.5 text-xs">Cancel</button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {r.status !== "approved" && (
                    <button onClick={() => setStatus(r, "approved")} className="rounded-lg p-2 text-success hover:bg-success/10" title="Approve" aria-label="Approve"><HiOutlineCheck size={18} /></button>
                  )}
                  {r.status !== "rejected" && (
                    <button onClick={() => setStatus(r, "rejected")} className="rounded-lg p-2 text-warning hover:bg-warning/10" title="Reject" aria-label="Reject"><HiOutlineX size={18} /></button>
                  )}
                  <button onClick={() => { setReplying(r.id); setDraft(r.reply || ""); }} className="rounded-lg p-2 text-ink2 hover:bg-blush" title="Reply" aria-label="Reply"><HiOutlineReply size={18} /></button>
                  <button onClick={() => remove(r)} className="rounded-lg p-2 text-danger hover:bg-danger/10" title="Delete" aria-label="Delete"><HiOutlineTrash size={18} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Reviews;