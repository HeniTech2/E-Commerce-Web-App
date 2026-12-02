import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { HiOutlinePlus, HiOutlinePencil, HiOutlineTrash } from "react-icons/hi";
import { getCoupons, addCoupon, updateCoupon, removeCoupon } from "../../api";
import { PageHeader, Modal, Field, Toggle, Pill, Empty, Loading, money, fmtDate } from "../components/AdminUI";

const BLANK = { id: "", code: "", type: "percent", value: 10, minOrder: 0, maxUses: "", expiresAt: "", active: true };

const couponState = (c) => {
  if (!c.active) return { label: "Disabled", tone: "grey" };
  if (c.expiresAt && new Date(c.expiresAt) < new Date()) return { label: "Expired", tone: "red" };
  if (c.maxUses != null && c.uses >= c.maxUses) return { label: "Used up", tone: "amber" };
  return { label: "Active", tone: "green" };
};

const Coupons = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const d = await getCoupons();
    if (d.success) setItems(d.coupons);
    else toast.error(d.message || "Could not load coupons");
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const edit = (c) =>
    setForm({ ...BLANK, ...c, maxUses: c.maxUses ?? "", expiresAt: c.expiresAt ? c.expiresAt.slice(0, 10) : "" });

  const submit = async () => {
    setSaving(true);
    const payload = {
      ...form,
      value: Number(form.value),
      minOrder: Number(form.minOrder) || 0,
      maxUses: form.maxUses === "" ? null : Number(form.maxUses),
      expiresAt: form.expiresAt || null,
    };
    const d = form.id ? await updateCoupon(payload) : await addCoupon(payload);
    setSaving(false);
    if (d.success) {
      toast.success(form.id ? "Coupon updated" : "Coupon created");
      setForm(null);
      load();
    } else toast.error(d.message || "Could not save coupon");
  };

  const toggle = async (c) => {
    setItems((prev) => prev.map((x) => (x.id === c.id ? { ...x, active: !c.active } : x)));
    const d = await updateCoupon({ id: c.id, active: !c.active });
    if (!d.success) {
      toast.error(d.message || "Could not update");
      load();
    }
  };

  const remove = async (c) => {
    if (!window.confirm(`Delete coupon ${c.code}?`)) return;
    const d = await removeCoupon(c.id);
    if (d.success) setItems((prev) => prev.filter((x) => x.id !== c.id));
    else toast.error(d.message || "Could not delete");
  };

  if (loading) return <Loading label="Loading coupons…" />;

  return (
    <div className="p-4 md:p-8">
      <PageHeader title="Coupons" subtitle="Discount codes customers can apply in their cart.">
        <button onClick={() => setForm({ ...BLANK })} className="btn-rose !py-2 text-sm">
          <HiOutlinePlus size={16} /> New coupon
        </button>
      </PageHeader>

      {items.length === 0 ? (
        <Empty>No coupons yet. Create one like <b>YUNA20</b> for 20% off.</Empty>
      ) : (
        <div className="adm-card overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead>
              <tr>
                <th className="adm-th">Code</th>
                <th className="adm-th">Discount</th>
                <th className="adm-th">Min. order</th>
                <th className="adm-th">Used</th>
                <th className="adm-th">Expires</th>
                <th className="adm-th">Status</th>
                <th className="adm-th">On</th>
                <th className="adm-th" />
              </tr>
            </thead>
            <tbody>
              {items.map((c) => {
                const st = couponState(c);
                return (
                  <tr key={c.id}>
                    <td className="adm-td font-mono font-semibold text-ink">{c.code}</td>
                    <td className="adm-td">{c.type === "percent" ? `${c.value}%` : money(c.value)}</td>
                    <td className="adm-td">{c.minOrder ? money(c.minOrder) : "—"}</td>
                    <td className="adm-td">{c.uses}{c.maxUses != null ? ` / ${c.maxUses}` : ""}</td>
                    <td className="adm-td text-stone">{c.expiresAt ? fmtDate(c.expiresAt) : "Never"}</td>
                    <td className="adm-td"><Pill tone={st.tone}>{st.label}</Pill></td>
                    <td className="adm-td"><Toggle checked={c.active} onChange={() => toggle(c)} label={`Enable ${c.code}`} /></td>
                    <td className="adm-td">
                      <div className="flex justify-end">
                        <button onClick={() => edit(c)} className="rounded-lg p-2 text-ink2 hover:bg-blush" aria-label="Edit"><HiOutlinePencil size={17} /></button>
                        <button onClick={() => remove(c)} className="rounded-lg p-2 text-danger hover:bg-danger/10" aria-label="Delete"><HiOutlineTrash size={17} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={!!form}
        onClose={() => setForm(null)}
        title={form?.id ? "Edit coupon" : "New coupon"}
        footer={
          <>
            <button onClick={() => setForm(null)} className="btn-outline-rose !py-2 text-sm">Cancel</button>
            <button onClick={submit} disabled={saving} className="btn-rose !py-2 text-sm">{saving ? "Saving…" : "Save"}</button>
          </>
        }
      >
        {form && (
          <div className="space-y-4">
            <Field label="Code">
              <input
                className="yuna-input font-mono uppercase"
                disabled={!!form.id}
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                placeholder="YUNA20"
              />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Type">
                <select className="yuna-input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  <option value="percent">Percent (%)</option>
                  <option value="fixed">Fixed amount</option>
                </select>
              </Field>
              <Field label={form.type === "percent" ? "Percent off" : "Amount off"}>
                <input type="number" min="0" className="yuna-input" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} />
              </Field>
              <Field label="Minimum order">
                <input type="number" min="0" className="yuna-input" value={form.minOrder} onChange={(e) => setForm({ ...form, minOrder: e.target.value })} />
              </Field>
              <Field label="Max uses" hint="Empty = unlimited">
                <input type="number" min="1" className="yuna-input" value={form.maxUses} onChange={(e) => setForm({ ...form, maxUses: e.target.value })} />
              </Field>
            </div>
            <Field label="Expires on" hint="Empty = never expires">
              <input type="date" className="yuna-input" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} />
            </Field>
            <div className="flex items-center gap-3">
              <Toggle checked={form.active} onChange={(v) => setForm({ ...form, active: v })} label="Active" />
              <span className="text-sm text-ink2">Active</span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Coupons;