import { useEffect, useState } from "react";
import { toast } from "sonner";
import { HiOutlineLocationMarker, HiOutlinePencil, HiOutlinePlus, HiOutlineTrash } from "react-icons/hi";
import { getAddresses, saveAddress, setDefaultAddress, removeAddress } from "../../api";
import { LIMITS, addressError, cleanLine } from "../../lib/validate";

const emptyForm = (name = "") => ({ id: null, name, phone: "", street: "", city: "Addis Ababa", isDefault: false });

const AddressesTab = ({ defaultName }) => {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null); // null = form closed
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getAddresses()
      .then((d) => {
        if (d.success) setAddresses(d.addresses || []);
        else toast.error(d.message || "Could not load addresses");
      })
      .catch(() => toast.error("Could not connect to server"))
      .finally(() => setLoading(false));
  }, []);

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSave = async (e) => {
    e.preventDefault();

    const problem = addressError(form);
    if (problem) {
      toast.error(problem);
      return;
    }

    setSaving(true);
    try {
      const d = await saveAddress({
        ...form,
        name: cleanLine(form.name),
        street: cleanLine(form.street),
        city: cleanLine(form.city),
        id: form.id || undefined,
      });
      if (d.success) {
        setAddresses(d.addresses);
        setForm(null);
        toast.success("Address saved");
      } else {
        toast.error(d.message || "Could not save address");
      }
    } catch {
      toast.error("Could not connect to server");
    } finally {
      setSaving(false);
    }
  };

  const handleDefault = async (id) => {
    const d = await setDefaultAddress(id);
    if (d.success) setAddresses(d.addresses);
    else toast.error(d.message || "Could not update");
  };

  const handleRemove = async (id) => {
    if (!window.confirm("Remove this address?")) return;
    const d = await removeAddress(id);
    if (d.success) {
      setAddresses(d.addresses);
      toast.success("Address removed");
    } else {
      toast.error(d.message || "Could not remove address");
    }
  };

  const label = "mb-1.5 block text-xs font-medium text-stone";

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-medium text-ink md:text-4xl">Addresses</h1>
          <p className="mb-8 mt-1 text-sm text-stone">Where we deliver your orders.</p>
        </div>
        {!form && addresses.length < 5 && (
          <button onClick={() => setForm(emptyForm(defaultName))} className="btn-rose !py-2.5 mb-8 text-sm">
            <HiOutlinePlus size={16} /> Add New Address
          </button>
        )}
      </div>

      {form && (
        <form onSubmit={handleSave} className="mb-6 space-y-4 rounded-3xl border border-border bg-white p-6 shadow-card">
          <p className="font-display text-lg font-semibold text-ink">{form.id ? "Edit address" : "New address"}</p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={label} htmlFor="ad-name">Full name</label>
              <input id="ad-name" required value={form.name} onChange={(e) => update("name", e.target.value)} maxLength={LIMITS.name.max} className="yuna-input" placeholder="Full name" />
            </div>
            <div>
              <label className={label} htmlFor="ad-phone">Phone</label>
              <input id="ad-phone" required value={form.phone} onChange={(e) => update("phone", e.target.value)} maxLength={20} inputMode="tel" className="yuna-input" placeholder="09xx xxx xxx" />
            </div>
            <div>
              <label className={label} htmlFor="ad-street">Street address / Kebele</label>
              <input id="ad-street" required value={form.street} onChange={(e) => update("street", e.target.value)} maxLength={LIMITS.street.max} className="yuna-input" placeholder="Street, area, house number" />
            </div>
            <div>
              <label className={label} htmlFor="ad-city">City</label>
              <input id="ad-city" required value={form.city} onChange={(e) => update("city", e.target.value)} maxLength={LIMITS.city.max} className="yuna-input" placeholder="City" />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-ink2">
            <input type="checkbox" checked={form.isDefault} onChange={(e) => update("isDefault", e.target.checked)} />
            Use as my default address
          </label>
          <div className="flex gap-3">
            <button type="submit" disabled={saving} className="btn-rose !py-2.5 text-sm">
              {saving ? "Saving…" : "Save address"}
            </button>
            <button type="button" onClick={() => setForm(null)} className="btn-outline-rose !py-2.5 text-sm">
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="py-10 text-center text-sm text-stone">Loading…</p>
      ) : addresses.length === 0 && !form ? (
        <div className="rounded-3xl border border-border bg-white p-10 text-center shadow-card">
          <HiOutlineLocationMarker className="mx-auto mb-3 text-primary" size={28} />
          <p className="text-sm text-stone">You haven't saved an address yet.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {addresses.map((a) => (
            <div key={a.id} className="rounded-3xl border border-border bg-white p-5 shadow-card">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="font-display text-base font-semibold text-ink">{a.name}</p>
                {a.isDefault && (
                  <span className="rounded-full bg-primaryLight px-2.5 py-0.5 text-[11px] font-semibold text-primary">Default</span>
                )}
              </div>
              <p className="text-sm text-ink2">{a.phone}</p>
              <p className="text-sm text-stone">{a.street}, {a.city}</p>
              <div className="mt-4 flex flex-wrap items-center gap-3 text-xs font-semibold">
                <button onClick={() => setForm({ ...a })} className="flex items-center gap-1 text-primary hover:underline">
                  <HiOutlinePencil size={13} /> Edit
                </button>
                {!a.isDefault && (
                  <button onClick={() => handleDefault(a.id)} className="text-primary hover:underline">Make default</button>
                )}
                <button onClick={() => handleRemove(a.id)} className="flex items-center gap-1 text-danger hover:underline">
                  <HiOutlineTrash size={13} /> Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AddressesTab;