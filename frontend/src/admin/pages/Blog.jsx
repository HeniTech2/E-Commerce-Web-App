import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { HiOutlinePlus, HiOutlinePencil, HiOutlineTrash, HiOutlinePhotograph, HiOutlineExternalLink } from "react-icons/hi";
import { fetchAllBlogPosts, saveBlogPost, removeBlogPost } from "../../api";
import { cldImage } from "../../lib/cloudinary";
import { PageHeader, Modal, Field, Toggle, Pill, Empty, Loading, fmtDate } from "../components/AdminUI";

const EMPTY = {
  id: "",
  title: "",
  slug: "",
  excerpt: "",
  body: "",
  category: "Style",
  author: "Yuna Team",
  published: true,
  file: null,
  preview: "",
};

const Blog = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null); // null = modal closed
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const data = await fetchAllBlogPosts();
    if (data.success) setItems(data.posts);
    else toast.error(data.message || "Could not load posts");
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openNew = () => setForm({ ...EMPTY });
  const openEdit = (p) =>
    setForm({
      ...EMPTY,
      ...p,
      excerpt: p.excerpt || "",
      file: null,
      preview: p.image || "",
    });

  const pickFile = (file) => {
    if (!file) return;
    setForm((f) => ({ ...f, file, preview: URL.createObjectURL(file) }));
  };

  const submit = async () => {
    if (!form.title.trim()) return toast.error("Please enter a title");
    if (!form.body.trim()) return toast.error("Please write the post content");

    setSaving(true);
    const fd = new FormData();
    fd.append("title", form.title);
    fd.append("excerpt", form.excerpt);
    fd.append("body", form.body);
    fd.append("category", form.category);
    fd.append("author", form.author);
    fd.append("published", form.published);
    if (form.id) {
      fd.append("id", form.id);
      fd.append("slug", form.slug);
    } else if (form.slug) {
      fd.append("slug", form.slug);
    }
    if (form.file) fd.append("image", form.file);

    const data = await saveBlogPost(fd, !!form.id);
    setSaving(false);
    if (data.success) {
      toast.success(form.id ? "Post updated" : "Post added");
      setForm(null);
      load();
    } else toast.error(data.message || "Could not save");
  };

  const togglePublished = async (p) => {
    const fd = new FormData();
    fd.append("id", p.id);
    fd.append("published", !p.published);
    setItems((prev) => prev.map((x) => (x.id === p.id ? { ...x, published: !p.published } : x)));
    const data = await saveBlogPost(fd, true);
    if (!data.success) {
      toast.error(data.message || "Could not update");
      load();
    }
  };

  const remove = async (p) => {
    if (!window.confirm(`Delete "${p.title}"? This cannot be undone.`)) return;
    const data = await removeBlogPost(p.id);
    if (data.success) {
      toast.success("Post deleted");
      setItems((prev) => prev.filter((x) => x.id !== p.id));
    } else toast.error(data.message || "Could not delete");
  };

  if (loading) return <Loading label="Loading posts…" />;

  const published = items.filter((p) => p.published).length;

  return (
    <div className="p-4 md:p-8">
      <PageHeader
        title="Blog"
        subtitle={`${items.length} posts — ${published} published, ${items.length - published} draft. Published posts appear on your store's Blog page.`}
      >
        <button onClick={openNew} className="btn-rose !py-2 text-sm">
          <HiOutlinePlus size={16} /> New post
        </button>
      </PageHeader>

      {items.length === 0 ? (
        <Empty>No posts yet. Write your first story with “New post”.</Empty>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((p) => (
            <div key={p.id} className="adm-card flex gap-4 p-4">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-blush">
                {p.image ? (
                  <img src={cldImage(p.image, { w: 200, h: 200, crop: "fill" })} alt={p.title} className="h-full w-full object-cover" />
                ) : (
                  <HiOutlinePhotograph size={28} className="text-stoneLight" />
                )}
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="line-clamp-2 font-display text-base font-semibold leading-snug text-ink">{p.title}</p>
                    <p className="truncate text-xs text-stone">
                      {p.category} · {fmtDate(p.createdAt)}
                    </p>
                  </div>
                  <Pill tone={p.published ? "green" : "grey"}>{p.published ? "Published" : "Draft"}</Pill>
                </div>
                <div className="mt-auto flex items-center gap-1 pt-2">
                  <Toggle checked={p.published} onChange={() => togglePublished(p)} label="Published" />
                  <span className="flex-1" />
                  {p.published && (
                    <a
                      href={`/blog/${p.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg p-2 text-ink2 hover:bg-blush"
                      aria-label="View on store"
                    >
                      <HiOutlineExternalLink size={17} />
                    </a>
                  )}
                  <button onClick={() => openEdit(p)} className="rounded-lg p-2 text-ink2 hover:bg-blush" aria-label="Edit">
                    <HiOutlinePencil size={17} />
                  </button>
                  <button onClick={() => remove(p)} className="rounded-lg p-2 text-danger hover:bg-danger/10" aria-label="Delete">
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
        title={form?.id ? "Edit post" : "New post"}
        wide
        footer={
          <>
            <button onClick={() => setForm(null)} className="btn-outline-rose !py-2 text-sm">Cancel</button>
            <button onClick={submit} disabled={saving} className="btn-rose !py-2 text-sm">
              {saving ? "Saving…" : "Save"}
            </button>
          </>
        }
      >
        {form && (
          <div className="space-y-4">
            <Field label="Title">
              <input
                className="yuna-input"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. 5 ways to style a pink blazer"
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Category">
                <input
                  className="yuna-input"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  placeholder="Style"
                />
              </Field>
              <Field label="Author">
                <input
                  className="yuna-input"
                  value={form.author}
                  onChange={(e) => setForm({ ...form, author: e.target.value })}
                  placeholder="Yuna Team"
                />
              </Field>
            </div>

            <Field
              label="Slug (optional)"
              hint="Used in the post link, like /blog/your-slug. Leave empty to create it from the title. Use English letters and numbers."
            >
              <input
                className="yuna-input"
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="5-ways-to-style-a-pink-blazer"
              />
            </Field>

            <Field label="Short summary" hint="Shown on the Blog list card.">
              <textarea
                rows={2}
                className="yuna-input"
                value={form.excerpt}
                onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
              />
            </Field>

            <Field label="Content" hint="Leave a blank line between paragraphs.">
              <textarea
                rows={10}
                className="yuna-input"
                value={form.body}
                onChange={(e) => setForm({ ...form, body: e.target.value })}
              />
            </Field>

            <Field label="Cover image">
              <div className="flex items-center gap-3">
                <div className="flex h-16 w-24 items-center justify-center overflow-hidden rounded-xl bg-blush">
                  {form.preview ? (
                    <img src={form.preview} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <HiOutlinePhotograph className="text-stoneLight" size={22} />
                  )}
                </div>
                <input type="file" accept="image/*" onChange={(e) => pickFile(e.target.files?.[0])} className="text-xs" />
              </div>
            </Field>

            <Field label="Published">
              <div className="flex items-center gap-3 pt-1">
                <Toggle checked={form.published} onChange={(v) => setForm({ ...form, published: v })} label="Published" />
                <span className="text-xs text-stone">
                  {form.published ? "Visible on your store" : "Saved as a draft — hidden from customers"}
                </span>
              </div>
            </Field>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Blog;