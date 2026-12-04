import { useContext, useMemo, useState } from "react";
import { toast } from "sonner";
import { ShopContext } from "../../context/ShopContext";
import { addProduct, updateProduct, removeProduct } from "../../api";
import { parseCsv } from "../../lib/productMeta";
import {
  HiOutlineTrash,
  HiOutlinePlus,
  HiOutlinePencil,
  HiStar,
  HiPhotograph,
  HiOutlineCube,
  HiOutlineCheckCircle,
  HiOutlineExclamation,
  HiOutlineBan,
} from "react-icons/hi";
import { HiVideoCamera, HiXMark } from "react-icons/hi2";
import {
  PageHeader,
  StatTile,
  Pill,
  Modal,
  Field,
  Empty,
  SearchBox,
  money,
} from "../components/AdminUI";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const resolveImage = (url) => {
  if (!url) return null;
  if (url.startsWith("http")) return url;
  return `${BASE_URL}${url}`;
};

const ProductImage = ({ src, alt, className }) => {
  const [failed, setFailed] = useState(false);
  const resolved = resolveImage(src);
  if (!resolved || failed) {
    return (
      <div className={`${className} flex items-center justify-center rounded-lg border border-border bg-blush`}>
        <HiPhotograph className="text-stoneLight" size={20} />
      </div>
    );
  }
  return <img src={resolved} alt={alt} className={className} onError={() => setFailed(true)} />;
};

const emptyForm = {
  name: "",
  price: "",
  category: "habesha",
  subCategory: "",
  description: "",
  sizesText: "",
  colorsText: "",
  brand: "",
  oldPrice: "",
  model3d: "", // NEW
  bestseller: false,
  stock: "99",
};

const emptyImages = { image1: null, image2: null, image3: null, image4: null };

const stockOf = (p) => p.stock ?? 99;

const AdminProducts = () => {
  const { products, categories, reloadProducts } = useContext(ShopContext);
  const [mode, setMode] = useState(null); // null | "add" | "edit"
  const [editTarget, setEditTarget] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [images, setImages] = useState(emptyImages);
  const [previews, setPreviews] = useState(emptyImages);
  const [video, setVideo] = useState(null);
  const [videoPreview, setVideoPreview] = useState(null);
  const [clearVideo, setClearVideo] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState(""); // "uploading" | "saving" | ""
  const [q, setQ] = useState("");
  const [catFilter, setCatFilter] = useState("all");

  const categoryLabel = (id) => categories.find((c) => c.id === id)?.label || id;

  const stats = useMemo(
    () => ({
      total: products.length,
      inStock: products.filter((p) => stockOf(p) > 5).length,
      low: products.filter((p) => stockOf(p) > 0 && stockOf(p) <= 5).length,
      out: products.filter((p) => stockOf(p) <= 0).length,
    }),
    [products]
  );

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return products.filter((p) => {
      if (catFilter !== "all" && p.category !== catFilter) return false;
      if (!term) return true;
      return `${p.name} ${p.brand || ""} ${p.category}`.toLowerCase().includes(term);
    });
  }, [products, q, catFilter]);

  const resetMedia = () => {
    setImages(emptyImages);
    setPreviews(emptyImages);
    setVideo(null);
    setVideoPreview(null);
    setClearVideo(false);
  };

  const openAdd = () => {
    setForm(emptyForm);
    resetMedia();
    setEditTarget(null);
    setMode("add");
  };

  const openEdit = (p) => {
    setForm({
      name: p.name,
      price: String(p.price),
      category: p.category,
      subCategory: p.subCategory || "",
      description: p.description || "",
      sizesText: (p.sizes || []).join(", "),
      colorsText: (p.colors || []).join(", "),
      brand: p.brand || "",
      oldPrice: p.oldPrice ? String(p.oldPrice) : "",
      model3d: p.model3d || "", // NEW
      bestseller: p.bestseller || false,
      stock: String(p.stock ?? 99),
    });
    resetMedia();
    setEditTarget(p);
    setMode("edit");
  };

  const handleImageChange = (key, file) => {
    if (!file) return;
    setImages((prev) => ({ ...prev, [key]: file }));
    setPreviews((prev) => ({ ...prev, [key]: URL.createObjectURL(file) }));
  };

  const handleVideoChange = (file) => {
    if (!file) return;
    // Warn if file is very large (>50 MB)
    if (file.size > 50 * 1024 * 1024) {
      toast.warning("Video is large (>50 MB). Upload may take a while — please be patient.");
    }
    setVideo(file);
    setVideoPreview(URL.createObjectURL(file));
    setClearVideo(false);
  };

  const removeVideoSelection = () => {
    setVideo(null);
    setVideoPreview(null);
    setClearVideo(true);
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveStatus(video ? "uploading" : "saving");

    try {
      const fd = new FormData();
      fd.append("name", form.name);
      fd.append("description", form.description);
      fd.append("price", form.price);
      fd.append("category", form.category);
      fd.append("subCategory", form.subCategory || form.category);
      fd.append("sizes", JSON.stringify(parseCsv(form.sizesText)));
      fd.append("colors", JSON.stringify(parseCsv(form.colorsText)));
      fd.append("brand", form.brand || "");
      fd.append("oldPrice", form.oldPrice || "");
      fd.append("model3d", form.model3d.trim()); // NEW
      fd.append("bestseller", form.bestseller ? "true" : "false");
      fd.append("stock", form.stock || "99");
      if (images.image1) fd.append("image1", images.image1);
      if (images.image2) fd.append("image2", images.image2);
      if (images.image3) fd.append("image3", images.image3);
      if (images.image4) fd.append("image4", images.image4);
      if (video) fd.append("video", video);
      if (clearVideo) fd.append("clearVideo", "true");

      let data;
      if (mode === "edit") {
        fd.append("id", editTarget.id);
        data = await updateProduct(fd);
        if (data.success) toast.success("Product updated");
        else toast.error(data.message || "Failed to update product");
      } else {
        data = await addProduct(fd);
        if (data.success) toast.success("Product added");
        else toast.error(data.message || "Failed to add product");
      }

      if (data.success) {
        setMode(null);
        reloadProducts();
      }
    } catch (err) {
      console.error("Save error:", err);
      toast.error("Could not connect to server. Check your connection.");
    } finally {
      setSaving(false);
      setSaveStatus("");
    }
  };

  const remove = async (id, name) => {
    if (!confirm(`Remove "${name}"?`)) return;
    try {
      const data = await removeProduct(id);
      if (data.success) {
        toast.success("Product removed");
        reloadProducts();
      } else {
        toast.error(data.message || "Failed to remove product");
      }
    } catch (err) {
      console.error("Remove error:", err);
      toast.error("Could not connect to server. Check your connection.");
    }
  };

  const existingImages = editTarget ? (editTarget.image || []).slice(0, 4) : [];
  const existingVideo = editTarget?.video || null;

  // Label shown inside the save button
  const savingLabel =
    saveStatus === "uploading"
      ? "Uploading video…"
      : saveStatus === "saving"
      ? "Saving…"
      : mode === "edit"
      ? "Save changes"
      : "Add product";

  const closeModal = () => {
    if (!saving) setMode(null);
  };

  return (
    <div className="p-4 md:p-8">
      <PageHeader title="Products" subtitle={`${products.length} items in your catalogue`}>
        <SearchBox value={q} onChange={setQ} placeholder="Search products…" />
        <button type="button" onClick={openAdd} className="btn-rose !px-5 !py-2.5 text-sm">
          <HiOutlinePlus size={18} /> Add product
        </button>
      </PageHeader>

      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatTile icon={HiOutlineCube} label="Total products" value={stats.total.toLocaleString()} />
        <StatTile icon={HiOutlineCheckCircle} label="In stock" value={stats.inStock.toLocaleString()} />
        <StatTile icon={HiOutlineExclamation} label="Low stock (5 or less)" value={stats.low.toLocaleString()} />
        <StatTile icon={HiOutlineBan} label="Out of stock" value={stats.out.toLocaleString()} />
      </div>

      {categories.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {[{ id: "all", label: "All" }, ...categories].map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCatFilter(c.id)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                catFilter === c.id
                  ? "border-primary bg-primary text-white shadow-soft"
                  : "border-border bg-white text-ink2 hover:border-primary/40"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      )}

      {filtered.length === 0 ? (
        <Empty>{products.length === 0 ? "No products yet — add your first one." : "No products match your filters."}</Empty>
      ) : (
        <div className="adm-card overflow-x-auto">
          <table className="w-full min-w-[720px]">
            <thead>
              <tr>
                <th className="adm-th">Product</th>
                <th className="adm-th">Category</th>
                <th className="adm-th">Price</th>
                <th className="adm-th">Stock</th>
                <th className="adm-th">Bestseller</th>
                <th className="adm-th text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const stock = stockOf(p);
                return (
                  <tr key={p.id} className="hover:bg-blush/60">
                    <td className="adm-td">
                      <div className="flex items-center gap-3">
                        <ProductImage src={p.image?.[0]} alt={p.name} className="h-12 w-10 rounded-lg object-cover" />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-ink">
                            {p.name}
                            {p.video && (
                              <span className="ml-2 rounded bg-primaryLight px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                                VIDEO
                              </span>
                            )}
                          </p>
                          {p.brand && <p className="truncate text-xs text-stone">{p.brand}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="adm-td capitalize text-ink2">{categoryLabel(p.category)}</td>
                    <td className="adm-td">
                      <p className="font-semibold text-ink">{money(p.price)}</p>
                      {p.oldPrice > p.price && <p className="text-xs text-stone line-through">{money(p.oldPrice)}</p>}
                    </td>
                    <td className="adm-td">
                      <Pill tone={stock <= 0 ? "red" : stock <= 5 ? "amber" : "green"}>
                        {stock <= 0 ? "Out of stock" : `${stock} left`}
                      </Pill>
                    </td>
                    <td className="adm-td">
                      {p.bestseller ? (
                        <span className="flex items-center gap-1 text-warning">
                          <HiStar size={14} /> Yes
                        </span>
                      ) : (
                        <span className="text-stoneLight">—</span>
                      )}
                    </td>
                    <td className="adm-td">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="rounded-lg p-2 text-stone transition-colors hover:bg-primaryLight hover:text-primary"
                          aria-label="Edit"
                        >
                          <HiOutlinePencil size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => remove(p.id, p.name)}
                          className="rounded-lg p-2 text-stone transition-colors hover:bg-danger/10 hover:text-danger"
                          aria-label="Delete"
                        >
                          <HiOutlineTrash size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Add / Edit Modal ── */}
      <Modal
        open={!!mode}
        onClose={closeModal}
        title={mode === "edit" ? "Edit product" : "New product"}
        wide
        footer={
          <>
            <button
              type="button"
              onClick={closeModal}
              disabled={saving}
              className="btn-outline-rose !px-5 !py-2.5 text-sm disabled:opacity-50"
            >
              Cancel
            </button>
            <button type="submit" form="product-form" disabled={saving} className="btn-rose !px-6 !py-2.5 text-sm">
              {saving && (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              )}
              {savingLabel}
            </button>
          </>
        }
      >
        <form id="product-form" onSubmit={save} className="space-y-4">
          <Field label="Product name">
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Floral Dress"
              className="yuna-input"
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Price (ETB)">
              <input
                required
                type="number"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                placeholder="Price"
                className="yuna-input"
              />
            </Field>
            <Field label="Stock quantity">
              <input
                type="number"
                min="0"
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                placeholder="Stock"
                className="yuna-input"
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Old price (optional)" hint="Shows the % OFF badge">
              <input
                type="number"
                min="0"
                value={form.oldPrice}
                onChange={(e) => setForm({ ...form, oldPrice: e.target.value })}
                placeholder="Old price"
                className="yuna-input"
              />
            </Field>
            <Field label="Brand (optional)">
              <input
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                placeholder="Brand"
                className="yuna-input"
              />
            </Field>
          </div>

          {/* NEW: optional 3D model */}
          <Field label="3D model link (optional)" hint="https link to a .glb file. The product page then shows a 3D view button.">
            <input
              value={form.model3d}
              onChange={(e) => setForm({ ...form, model3d: e.target.value })}
              placeholder="https://.../product.glb"
              className="yuna-input"
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Sizes" hint="Comma separated, e.g. S, M, L">
              <input
                value={form.sizesText}
                onChange={(e) => setForm({ ...form, sizesText: e.target.value })}
                placeholder="S, M, L"
                className="yuna-input"
              />
            </Field>
            <Field label="Colours" hint="Comma separated, e.g. Pink, Blue, #C85A7C">
              <input
                value={form.colorsText}
                onChange={(e) => setForm({ ...form, colorsText: e.target.value })}
                placeholder="Pink, Blue"
                className="yuna-input"
              />
            </Field>
          </div>

          <Field label="Category">
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="yuna-input"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Description">
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe the product"
              rows={3}
              className="yuna-input"
            />
          </Field>

          <label className="flex cursor-pointer items-center gap-2 text-sm text-ink2">
            <input
              type="checkbox"
              checked={form.bestseller}
              onChange={(e) => setForm({ ...form, bestseller: e.target.checked })}
              className="h-4 w-4 accent-primary"
            />
            Mark as bestseller
          </label>

          {/* ── Images ── */}
          <div>
            <p className="mb-1 text-xs font-semibold text-ink2">
              {mode === "edit" ? "New images (leave empty to keep current)" : "Product images (up to 4)"}
            </p>
            {mode === "edit" && existingImages.length > 0 && (
              <div className="mb-2 flex gap-2">
                {existingImages.map((img, i) => (
                  <div key={i} className="h-16 w-14 overflow-hidden rounded-lg border border-border">
                    <ProductImage src={img} alt="" className="h-full w-full object-cover" />
                  </div>
                ))}
                <p className="ml-1 self-center text-xs text-stone">Current images</p>
              </div>
            )}
            <div className="grid grid-cols-4 gap-2">
              {["image1", "image2", "image3", "image4"].map((key) => (
                <label
                  key={key}
                  className="group relative flex aspect-square cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-border bg-blush transition-colors hover:border-primary/60"
                >
                  {previews[key] ? (
                    <>
                      <img src={previews[key]} alt="" className="h-full w-full object-cover" />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 transition-opacity group-hover:opacity-100">
                        <span className="text-xs font-semibold text-white">Change</span>
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col items-center gap-1">
                      <HiPhotograph className="text-stoneLight" size={20} />
                      <span className="text-[10px] text-stone">Upload</span>
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageChange(key, e.target.files[0])}
                  />
                </label>
              ))}
            </div>
          </div>

          {/* ── Video ── */}
          <div>
            <p className="mb-1 flex items-center gap-1 text-xs font-semibold text-ink2">
              <HiVideoCamera size={13} /> Product video (optional — mp4, mov, webm)
            </p>

            {/* Existing video in edit mode */}
            {mode === "edit" && existingVideo && !clearVideo && !videoPreview && (
              <div className="relative mb-2 overflow-hidden rounded-xl border border-border">
                <video src={existingVideo} className="max-h-36 w-full object-cover" muted playsInline preload="metadata" />
                <div className="absolute right-2 top-2 flex items-center gap-1">
                  <span className="rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white">
                    Current video
                  </span>
                  <button
                    type="button"
                    onClick={removeVideoSelection}
                    className="rounded-full bg-danger p-1 text-white transition-colors hover:bg-red-700"
                  >
                    <HiXMark size={12} />
                  </button>
                </div>
              </div>
            )}

            {/* New video preview */}
            {videoPreview && (
              <div className="relative mb-2 overflow-hidden rounded-xl border border-primary">
                <video src={videoPreview} className="max-h-36 w-full object-cover" muted playsInline preload="metadata" />
                <div className="absolute right-2 top-2 flex items-center gap-1">
                  {video && (
                    <span className="rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white">
                      {(video.size / (1024 * 1024)).toFixed(1)} MB
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={removeVideoSelection}
                    className="rounded-full bg-danger p-1 text-white transition-colors hover:bg-red-700"
                  >
                    <HiXMark size={12} />
                  </button>
                </div>
              </div>
            )}

            {/* Upload button — shown when no video selected yet */}
            {!videoPreview && !(mode === "edit" && existingVideo && !clearVideo) && (
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border-2 border-dashed border-border bg-blush px-4 py-3 text-sm text-stone transition-colors hover:border-primary/60">
                <HiVideoCamera size={18} className="text-stoneLight" />
                <span>Click to upload video</span>
                <input
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(e) => handleVideoChange(e.target.files[0])}
                />
              </label>
            )}

            {/* Replace link — shown when existing video is visible */}
            {mode === "edit" && existingVideo && !clearVideo && !videoPreview && (
              <label className="mt-1 flex cursor-pointer items-center gap-1 text-xs text-primary hover:underline">
                <HiVideoCamera size={13} /> Upload new video to replace
                <input
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(e) => handleVideoChange(e.target.files[0])}
                />
              </label>
            )}

            {/* Upload size hint */}
            {video && (
              <p className="mt-1 text-[10px] text-stone">
                ⏳ Large videos may take 15–60 seconds to upload to Cloudinary. Please wait after clicking save.
              </p>
            )}
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminProducts;