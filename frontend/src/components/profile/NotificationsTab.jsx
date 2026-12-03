import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { HiOutlineBell, HiOutlineTrash, HiOutlineCheck } from "react-icons/hi";
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  removeNotification,
} from "../../api";

// "5 min ago", "2 h ago", "3 d ago", then a normal date
const timeAgo = (value) => {
  const diff = Date.now() - new Date(value).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "Just now";
  if (min < 60) return `${min} min ago`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} d ago`;
  return new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};

// onUnreadChange lets the Profile page keep the sidebar badge in sync
const NotificationsTab = ({ onUnreadChange }) => {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const unread = items.filter((n) => !n.read).length;

  // Whenever the list changes, tell the parent the new unread number
  useEffect(() => {
    if (!loading && onUnreadChange) onUnreadChange(unread);
  }, [unread, loading, onUnreadChange]);

  useEffect(() => {
    getNotifications()
      .then((d) => {
        if (d.success) setItems(d.notifications || []);
        else toast.error(d.message || "Could not load notifications");
      })
      .catch(() => toast.error("Could not connect to server"))
      .finally(() => setLoading(false));
  }, []);

  // Open a notification: mark it read, then go to its link (if any)
  const handleOpen = async (n) => {
    if (!n.read) {
      setItems((list) => list.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
      markNotificationRead(n.id).catch(() => {});
    }
    if (n.link) navigate(n.link);
  };

  const handleMarkAll = async () => {
    try {
      const d = await markAllNotificationsRead();
      if (d.success) {
        setItems((list) => list.map((x) => ({ ...x, read: true })));
      } else {
        toast.error(d.message || "Could not update notifications");
      }
    } catch {
      toast.error("Could not connect to server");
    }
  };

  const handleRemove = async (id) => {
    try {
      const d = await removeNotification(id);
      if (d.success) {
        setItems((list) => list.filter((x) => x.id !== id));
      } else {
        toast.error(d.message || "Could not delete notification");
      }
    } catch {
      toast.error("Could not connect to server");
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-medium text-ink md:text-4xl">Notifications</h1>
          <p className="mb-8 mt-1 text-sm text-stone">Updates about your orders and payments.</p>
        </div>
        {unread > 0 && (
          <button
            onClick={handleMarkAll}
            className="mb-8 flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
          >
            <HiOutlineCheck size={14} /> Mark all as read
          </button>
        )}
      </div>

      {loading ? (
        <p className="py-10 text-center text-sm text-stone">Loading…</p>
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-border bg-white p-10 text-center shadow-card">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primaryLight">
            <HiOutlineBell className="text-primary" size={24} />
          </div>
          <p className="mb-4 text-sm text-stone">
            No notifications yet. We'll tell you here when something happens with your orders.
          </p>
          <Link to="/shop" className="btn-rose !py-2.5 text-sm">Browse products</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n.id}
              className={`flex items-start gap-4 rounded-3xl border p-4 shadow-card transition-colors md:p-5 ${
                n.read ? "border-border bg-white" : "border-primary/30 bg-primaryLight/40"
              }`}
            >
              <div className="relative mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primaryLight">
                <HiOutlineBell className="text-primary" size={18} />
                {!n.read && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-primary ring-2 ring-white" />}
              </div>

              <button onClick={() => handleOpen(n)} className="min-w-0 flex-1 text-left">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className={`font-display text-sm text-ink ${n.read ? "font-medium" : "font-semibold"}`}>{n.title}</p>
                  <span className="text-[11px] text-stone">{timeAgo(n.createdAt)}</span>
                </div>
                {n.body && <p className="mt-1 text-sm text-ink2">{n.body}</p>}
                {n.link && <p className="mt-2 text-xs font-semibold text-primary">View details →</p>}
              </button>

              <button
                onClick={() => handleRemove(n.id)}
                aria-label="Delete notification"
                className="shrink-0 rounded-lg p-2 text-stone transition-colors hover:bg-red-50 hover:text-danger"
              >
                <HiOutlineTrash size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default NotificationsTab;