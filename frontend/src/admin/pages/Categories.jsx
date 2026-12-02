import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { HiOutlinePlus, HiOutlinePencil, HiOutlineTrash, HiOutlinePhotograph } from "react-icons/hi";
import { fetchAllCategories, saveCategory, removeCategory } from "../../api";
import { cldImage } from "../../lib/cloudinary";
import { PageHeader, Modal, Field, Toggle, Pill, Empty, Loading } from "../components/AdminUI";

const EMPTY = { id: "", name: "", slug: "", description: "", order: 0, isVisible: true, file: null, preview: "" };

const Categories = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null); // null = modal closed
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const data = await fetchAllCategories();
    if (data.success) setItems(data.categories);
    else toast.error(data.message || "Could not load categories");
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openNew = () => setForm({ ...EMPTY, order: items.length + 1 });
  const openEdit = (c) =>
    setForm({ ...EMPTY, ...c, description: c.description || "", file: null, preview: c.image || "" });

  const pickFile = (file) => {
    if (!file) return;
    setForm((f) => ({ ...f, file, preview: URL.createObjectURL(file) }));
  };

  const submit = async () => {
    if (!form.name.trim()) return toast.error("Please enter a category name");
    setSaving(true);
    const fd = new FormData();
    fd.append("name", form.name);
    fd.append("description", form.description);
    fd.append("order", form.order);
    fd.append("isVisible", form.isVisible);
    if (form.id) fd.append("id", form.id);
    else if (form.slug) fd.append("slug", form.slug);
    if (form.file) fd.append("image", form.file);

    const data = await saveCategory(fd, !!form.id);
    setSaving(false);
    if (data.success) {
      toast.success(form.id ? "Category updated" : "Category added");
      setForm(null);
      load();
    } else toast.error(data.message || "Could not save");
  };

  const toggleVisible = async (c) => {
    const fd = new FormData();
    fd.append("id", c.id);
    fd.append("isVisible", !c.isVisible);
    setItems((prev) => prev.map((x) => (x.id === c.id ? { ...x, isVisible: !c.isVisible } : x)));
    const data = await saveCategory(fd, true);
    if (!data.success) {
      toast.error(data.message || "Could not update");
      load();
    }
  };

  const remove = async (c) => {
    if (c.productCount > 0 && !window.confirm(`${c.productCount} product(s) use "${c.name}". Delete the category anyway? The products stay.`)) return;
    if (c.productCount === 0 && !window.confirm(`Delete "${c.name}"?`)) return;
    const data = await removeCategory(c.id);
    if (data.success) {
      toast.success("Category deleted");
      setItems((prev) => prev.filter((x) => x.id !== c.id));
    } else toast.error(data.message || "Could not delete");
  };

  if (loading) return <Loading label="Loading categories…" />;

  return (
    <div className="p-4 md:p-8">
      <PageHeader title="Categories" subtitle={`${items.length} categories — these appear in "Shop by Category" on your store.`}>
        <button onClick={openNew} className="btn-rose !py-2 text-sm">
          <HiOutlinePlus size={16} /> Add category
        </button>
      </PageHeader>

      {items.length === 0 ? (
        <Empty>No categories yet. Add your first one, or run <code>npm run seed:admin</code> in the backend.</Empty>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((c) => (
            <div key={c.id} className="adm-card flex gap-4 p-4">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-blush">
                {c.image ? (
                  <img src={cldImage(c.image, { w: 200, h: 200, crop: "fill" })} alt={c.name} className="h-full w-full object-cover" />
                ) : (
                  <HiOutlinePhotograph size={28} className="text-stoneLight" />
                )}
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-display text-lg font-semibold text-ink">{c.name}</p>
                    <p className="truncate text-xs text-stone">/{c.slug}</p>
                  </div>
                  <Pill tone={c.isVisible ? "green" : "grey"}>{c.isVisible ? "Visible" : "Hidden"}</Pill>
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-stone">{c.description || "No description"}</p>
                <p className="mt-auto pt-2 text-xs font-medium text-ink2">{c.productCount} products</p>
                <div className="mt-2 flex items-center gap-1">
                  <Toggle checked={c.isVisible} onChange={() => toggleVisible(c)} label="Show on store" />
                  <span className="flex-1" />
                  <button onClick={() => openEdit(c)} className="rounded-lg p-2 text-ink2 hover:bg-blush" aria-label="Edit">
                    <HiOutlinePencil size={17} />
                  </button>
                  <button onClick={() => remove(c)} className="rounded-lg p-2 text-danger hover:bg-danger/10" aria-label="Delete">
                    <HiOutlineTrash size={17} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={!!form}
        onClose={() => setForm(null)}
        title={form?.id ? "Edit category" : "New category"}
        footer={
          <>
            <button onClick={() => setForm(null)} className="btn-outline-rose !py-2 text-sm">Cancel</button>
            <button onClick={submit} disabled={saving} className="btn-rose !py-2 text-sm">{saving ? "Saving…" : "Save"}</button>
          </>
        }
      >
        {form && (
          <div className="space-y-4">
            <Field label="Name">
              <input className="yuna-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Beauty" />
            </Field>
            {!form.id && (
              <Field label="Slug (optional)" hint="Used in the URL and to match products. Leave empty to create it from the name.">
                <input className="yuna-input" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="beauty" />
              </Field>
            )}
            <Field label="Description">
              <textarea rows={3} className="yuna-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Order">
                <input type="number" className="yuna-input" value={form.order} onChange={(e) => setForm({ ...form, order: e.target.value })} />
              </Field>
              <Field label="Show on store">
                <div className="pt-2"><Toggle checked={form.isVisible} onChange={(v) => setForm({ ...form, isVisible: v })} label="Show on store" /></div>
              </Field>
            </div>
            <Field label="Image">
              <div className="flex items-center gap-3">
                <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl bg-blush">
                  {form.preview ? <img src={form.preview} alt="" className="h-full w-full object-cover" /> : <HiOutlinePhotograph className="text-stoneLight" size={22} />}
                </div>
                <input type="file" accept="image/*" onChange={(e) => pickFile(e.target.files?.[0])} className="text-xs" />
              </div>
            </Field>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Categories;