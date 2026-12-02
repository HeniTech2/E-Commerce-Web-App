import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { HiOutlineMail, HiOutlineTrash, HiOutlineCheck } from "react-icons/hi";
import { getMessages, setMessageStatus, removeMessage } from "../../api";
import { PageHeader, Pill, Empty, Loading, fmtDate } from "../components/AdminUI";

const TONE = { unread: "pink", read: "grey", replied: "green" };

const Messages = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);

  const load = useCallback(async () => {
    const d = await getMessages();
    if (d.success) setItems(d.messages);
    else toast.error(d.message || "Could not load messages");
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const selected = items.find((m) => m.id === selectedId) || null;

  const setStatus = async (m, status) => {
    setItems((prev) => prev.map((x) => (x.id === m.id ? { ...x, status } : x)));
    const d = await setMessageStatus(m.id, status);
    if (!d.success) {
      toast.error(d.message || "Could not update");
      load();
    }
  };

  const open = (m) => {
    setSelectedId(m.id);
    if (m.status === "unread") setStatus(m, "read");
  };

  const remove = async (m) => {
    if (!window.confirm("Delete this message?")) return;
    const d = await removeMessage(m.id);
    if (d.success) {
      setItems((prev) => prev.filter((x) => x.id !== m.id));
      setSelectedId(null);
    } else toast.error(d.message || "Could not delete");
  };

  if (loading) return <Loading label="Loading messages…" />;

  const unread = items.filter((m) => m.status === "unread").length;
  const mailto = (m) =>
    `mailto:${m.email}?subject=${encodeURIComponent("Re: your message to Yuna")}&body=${encodeURIComponent(`Hi ${m.name},\n\n\n\n— Yuna Support`)}`;

  return (
    <div className="p-4 md:p-8">
      <PageHeader title="Messages" subtitle={`${unread} unread · messages sent from your Contact page.`} />

      {items.length === 0 ? (
        <Empty>No messages yet.</Empty>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
          <div className="adm-card max-h-[70vh] overflow-y-auto p-2">
            {items.map((m) => (
              <button
                key={m.id}
                onClick={() => open(m)}
                className={`block w-full rounded-2xl px-4 py-3 text-left transition-colors ${
                  selectedId === m.id ? "bg-primaryLight" : "hover:bg-blush"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`truncate text-sm ${m.status === "unread" ? "font-bold text-ink" : "font-medium text-ink2"}`}>{m.name}</span>
                  <span className="shrink-0 text-[11px] text-stone">{fmtDate(m.createdAt)}</span>
                </div>
                <p className="truncate text-xs text-stone">{m.body}</p>
                <div className="mt-1"><Pill tone={TONE[m.status]}>{m.status}</Pill></div>
              </button>
            ))}
          </div>

          <div className="adm-card p-6">
            {!selected ? (
              <p className="py-16 text-center text-sm text-stone">Select a message to read it.</p>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-ink">{selected.name}</h2>
                    <p className="text-sm text-stone">{selected.email} · {fmtDate(selected.createdAt)}</p>
                  </div>
                  <Pill tone={TONE[selected.status]}>{selected.status}</Pill>
                </div>
                {selected.subject && <p className="mt-4 font-semibold text-ink2">{selected.subject}</p>}
                <p className="mt-3 whitespace-pre-line rounded-2xl bg-blush p-4 text-sm leading-relaxed text-ink2">{selected.body}</p>

                <div className="mt-5 flex flex-wrap gap-2">
                  <a href={mailto(selected)} onClick={() => setStatus(selected, "replied")} className="btn-rose !py-2 text-sm">
                    <HiOutlineMail size={16} /> Reply by email
                  </a>
                  {selected.status !== "replied" && (
                    <button onClick={() => setStatus(selected, "replied")} className="btn-outline-rose !py-2 text-sm">
                      <HiOutlineCheck size={16} /> Mark replied
                    </button>
                  )}
                  {selected.status !== "unread" && (
                    <button onClick={() => setStatus(selected, "unread")} className="btn-outline-rose !py-2 text-sm">Mark unread</button>
                  )}
                  <button onClick={() => remove(selected)} className="ml-auto rounded-full p-2.5 text-danger hover:bg-danger/10" aria-label="Delete">
                    <HiOutlineTrash size={18} />
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Messages;