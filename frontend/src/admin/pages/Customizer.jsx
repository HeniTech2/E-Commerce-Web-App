
// ══════════════════════════════════════════════════════════════════════════════
//  PAGE SECTIONS MANAGER
// ══════════════════════════════════════════════════════════════════════════════

const SectionTypeLabel = { text: "Text", image: "Image", text_image: "Text + Image", video: "Video" };
const PositionLabel = { left: "Left", center: "Center", right: "Right" };

const EMPTY_FORM = { type: "text", title: "", body: "", isVisible: true, position: "center", imagePosition: "center", bgColor: "" };
const EMPTY_IMAGES = { img1: null, img2: null, img3: null, img4: null, prev1: "", prev2: "", prev3: "", prev4: "", url1: "", url2: "", url3: "", url4: "" };
const MAX_VIDEOS = 6;

const PageSectionsManager = () => {
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });

  // Image state
  const [imgs, setImgs] = useState({ ...EMPTY_IMAGES });
  const [bgImageFile, setBgImageFile] = useState(null);
  const [bgImagePreview, setBgImagePreview] = useState("");
  const [existingBgImageUrl, setExistingBgImageUrl] = useState("");
  const bgFileRef = useRef();
  const fileRef1 = useRef();
  const fileRef2 = useRef();
  const fileRef3 = useRef();
  const fileRef4 = useRef();

  // Video state — up to 6 videos.
  // existingVideoUrls: URLs already saved on the server that the admin wants to KEEP.
  // newVideoFiles: newly selected File objects (not yet uploaded) with local preview URLs.
  const [existingVideoUrls, setExistingVideoUrls] = useState([]); // string[]
  const [newVideoFiles, setNewVideoFiles] = useState([]); // { file, preview }[]
  const videoFileRef = useRef();

  const [saving, setSaving] = useState(false);

  const totalVideoCount = existingVideoUrls.length + newVideoFiles.length;

  const load = async () => {
    setLoading(true);
    const d = await api("/sections");
    if (d.success) setSections(d.sections);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);
  useEffect(() => { return () => { if (bgImagePreview) URL.revokeObjectURL(bgImagePreview); }; }, [bgImagePreview]);
  useEffect(() => {
    return () => { newVideoFiles.forEach((v) => URL.revokeObjectURL(v.preview)); };
  }, [newVideoFiles]);

  const resetForm = () => {
    setForm({ ...EMPTY_FORM });
    setAdding(false);
    setEditId(null);
    setImgs({ ...EMPTY_IMAGES });
    setExistingBgImageUrl("");
    setBgImageFile(null);
    if (bgImagePreview) URL.revokeObjectURL(bgImagePreview);
    setBgImagePreview("");
    newVideoFiles.forEach((v) => URL.revokeObjectURL(v.preview));
    setNewVideoFiles([]);
    setExistingVideoUrls([]);
  };

  const onImageChange = (slot, e) => {
    const file = e.target.files[0];
    if (!file) return;
    const prevKey = `prev${slot}`;
    if (imgs[prevKey]) URL.revokeObjectURL(imgs[prevKey]);
    setImgs((p) => ({ ...p, [`img${slot}`]: file, [prevKey]: URL.createObjectURL(file) }));
  };

  const removeImg = (slot) => {
    const prevKey = `prev${slot}`;
    if (imgs[prevKey]) URL.revokeObjectURL(imgs[prevKey]);
    setImgs((p) => ({ ...p, [`img${slot}`]: null, [prevKey]: "", [`url${slot}`]: "" }));
  };

  const onBgImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (bgImagePreview) URL.revokeObjectURL(bgImagePreview);
    setBgImageFile(file);
    setBgImagePreview(URL.createObjectURL(file));
  };

  const removeBgImage = () => {
    if (bgImagePreview) URL.revokeObjectURL(bgImagePreview);
    setBgImageFile(null);
    setBgImagePreview("");
    setExistingBgImageUrl("");
  };

  // ── Video handlers (up to 6 total, existing + new combined) ──────────────────
  const onVideoFilesSelected = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const room = MAX_VIDEOS - totalVideoCount;
    if (room <= 0) {
      alert(`You can upload a maximum of ${MAX_VIDEOS} videos per section.`);
      e.target.value = "";
      return;
    }
    const toAdd = files.slice(0, room).map((file) => ({ file, preview: URL.createObjectURL(file) }));
    if (files.length > room) {
      alert(`Only ${room} more video(s) could be added (max ${MAX_VIDEOS} total). The rest were skipped.`);
    }
    setNewVideoFiles((prev) => [...prev, ...toAdd]);
    e.target.value = "";
  };

  const removeExistingVideo = (url) => {
    setExistingVideoUrls((prev) => prev.filter((u) => u !== url));
  };

  const removeNewVideo = (index) => {
    setNewVideoFiles((prev) => {
      const copy = [...prev];
      URL.revokeObjectURL(copy[index].preview);
      copy.splice(index, 1);
      return copy;
    });
  };

  const save = async () => {
    setSaving(true);
    const endpoint = editId ? "/sections/update" : "/sections/create";
    const fd = new FormData();
    fd.append("type", form.type);
    fd.append("title", form.title || "");
    fd.append("body", form.body || "");
    fd.append("isVisible", String(form.isVisible));
    fd.append("position", form.position || "center");
    fd.append("imagePosition", form.imagePosition || "center");
    fd.append("bgColor", form.bgColor || "");
    fd.append("order", editId ? (sections.find((s) => s.id === editId)?.order ?? 0) : sections.length);
    if (editId) fd.append("id", editId);

    // Images
    const imgKeys = ["image", "image2", "image3", "image4"];
    const imgFields = [imgs.img1, imgs.img2, imgs.img3, imgs.img4];
    const urlFields = [imgs.url1, imgs.url2, imgs.url3, imgs.url4];
    const removeKeys = ["removeImage", "removeImage2", "removeImage3", "removeImage4"];
    imgKeys.forEach((key, i) => {
      if (imgFields[i]) { fd.append(key, imgFields[i]); }
      else if (editId && !urlFields[i]) { fd.append(removeKeys[i], "true"); }
    });

    // Background image
    if (bgImageFile) { fd.append("bgImage", bgImageFile); }
    else if (editId && !existingBgImageUrl) { fd.append("removeBgImage", "true"); }

    // Videos — tell the backend which existing URLs to keep, then attach new files as video1..video6
    fd.append("existingVideoUrls", JSON.stringify(existingVideoUrls));
    newVideoFiles.forEach((v, i) => {
      fd.append(`video${i + 1}`, v.file);
    });

    const d = await apiForm(endpoint, fd);
    if (d.success) {
      if (editId) setSections((p) => p.map((s) => (s.id === editId ? d.section : s)));
      else setSections((p) => [...p, d.section]);
      resetForm();
    } else {
      alert(d.message || "Save failed");
    }
    setSaving(false);
  };

  const remove = async (id) => {
    if (!confirm("Delete this section?")) return;
    const d = await api("/sections/delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    if (d.success) setSections((p) => p.filter((s) => s.id !== id));
    else alert(d.message || "Delete failed");
  };

  const toggleVisible = async (section) => {
    const fd = new FormData();
    fd.append("id", section.id);
    fd.append("isVisible", String(!section.isVisible));
    const d = await apiForm("/sections/update", fd);
    if (d.success) setSections((p) => p.map((s) => (s.id === section.id ? d.section : s)));
  };

  const move = async (index, dir) => {
    const arr = [...sections]; const si = index + dir;
    if (si < 0 || si >= arr.length) return;
    [arr[index], arr[si]] = [arr[si], arr[index]]; setSections(arr);
    await api("/sections/reorder", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: arr.map((s) => s.id) }) });
  };

  const startEdit = (section) => {
    setEditId(section.id);
    setForm({ type: section.type, title: section.title || "", body: section.body || "", isVisible: section.isVisible, position: section.position || "center", imagePosition: section.imagePosition || "center", bgColor: section.bgColor || "" });
    setImgs({ img1: null, img2: null, img3: null, img4: null, prev1: "", prev2: "", prev3: "", prev4: "", url1: section.imageUrl || "", url2: section.image2Url || "", url3: section.image3Url || "", url4: section.image4Url || "" });
    setExistingBgImageUrl(section.bgImageUrl || "");
    setBgImageFile(null);
    if (bgImagePreview) URL.revokeObjectURL(bgImagePreview);
    setBgImagePreview("");
    newVideoFiles.forEach((v) => URL.revokeObjectURL(v.preview));
    setNewVideoFiles([]);
    setExistingVideoUrls(Array.isArray(section.videoUrls) ? section.videoUrls : []);
    setAdding(true);
  };

  if (loading) return <div className="text-sm text-slate-400 py-8 text-center">Loading…</div>;

  const showImages = form.type === "image" || form.type === "text_image";
  const showText = form.type === "text" || form.type === "text_image";
  const showVideo = form.type === "video";

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-bold">Custom Page Sections</h2>
          <p className="text-xs text-slate-400 mt-0.5">Add text blocks, images, videos, or mixed sections to your storefront</p>
        </div>
        {!adding && <Btn variant="primary" onClick={() => setAdding(true)}><HiOutlinePlus size={15} /> New section</Btn>}
      </div>

      {adding && (
        <Card>
          <p className="text-sm font-semibold mb-4">{editId ? "Edit section" : "New section"}</p>
          <div className="space-y-4">

            {/* Type selector */}
            <div>
              <label className="text-xs text-slate-500 mb-1.5 block">Section type</label>
              <div className="flex gap-2 flex-wrap">
                {Object.entries(SectionTypeLabel).map(([val, lbl]) => (
                  <button
                    key={val}
                    onClick={() => setForm((p) => ({ ...p, type: val }))}
                    className="px-3 py-1.5 rounded-xl text-xs font-medium border transition-all flex items-center gap-1"
                    style={form.type === val ? { background: "var(--admin-primary)", color: "#fff", borderColor: "transparent" } : { borderColor: "#F6D9E3", color: "#64748B" }}
                  >
                    {val === "video" && <HiVideoCamera size={12} />}
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            {/* Title — shown for all types */}
            <div>
              <label className="text-xs text-slate-500 mb-1 block">Title</label>
              <Input value={form.title} onChange={(v) => setForm((p) => ({ ...p, title: v }))} placeholder="Section title" />
            </div>

            {/* Body text */}
            {showText && (
              <div>
                <label className="text-xs text-slate-500 mb-1 block">Body text</label>
                <Textarea value={form.body} onChange={(v) => setForm((p) => ({ ...p, body: v }))} placeholder="Enter content…" rows={4} />
              </div>
            )}

            {/* Image upload — 4 slots */}
            {showImages && (
              <div>
                <label className="text-xs text-slate-500 mb-2 block font-medium">Images <span className="text-slate-300">(up to 4 — displayed as a grid)</span></label>
                <div className="grid grid-cols-2 gap-3">
                  {[1, 2, 3, 4].map((slot) => {
                    const refs = [fileRef1, fileRef2, fileRef3, fileRef4];
                    const cur = imgs[`prev${slot}`] || imgs[`url${slot}`];
                    return (
                      <div key={slot}>
                        <p className="text-xs text-slate-400 mb-1">Image {slot}</p>
                        {cur ? (
                          <div className="relative h-28 rounded-xl overflow-hidden border border-slate-100">
                            <img src={cur} alt={`Image ${slot}`} className="w-full h-full object-cover" />
                            <button onClick={() => removeImg(slot)} className="absolute top-1.5 right-1.5 bg-white/90 hover:bg-white rounded-lg p-1 text-red-500 shadow"><HiOutlineX size={13} /></button>
                          </div>
                        ) : (
                          <div className="border-2 border-dashed border-slate-200 rounded-xl h-28 flex flex-col items-center justify-center text-slate-400 text-xs cursor-pointer hover:border-indigo-300 hover:text-indigo-400 transition-colors gap-1" onClick={() => refs[slot - 1].current?.click()}>
                            <HiOutlinePhotograph size={20} />
                            <span>Click to upload</span>
                          </div>
                        )}
                        <input ref={refs[slot - 1]} type="file" accept="image/*" className="sr-only" onChange={(e) => onImageChange(slot, e)} />
                        <button onClick={() => refs[slot - 1].current?.click()} className="mt-1.5 text-xs text-indigo-500 hover:text-indigo-700 font-medium">{cur ? "Change" : "Upload"}</button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ── VIDEO UPLOAD — up to 6 videos, grid layout ── */}
            {showVideo && (
              <div>
                <label className="text-xs text-slate-500 mb-2 block font-medium flex items-center gap-1">
                  <HiVideoCamera size={13} /> Videos
                  <span className="text-slate-300 font-normal">
                    (up to {MAX_VIDEOS} — displayed as a grid · {totalVideoCount}/{MAX_VIDEOS} added)
                  </span>
                </label>

                <div className="grid grid-cols-2 gap-3 mb-3">
                  {/* Existing videos already saved on the server */}
                  {existingVideoUrls.map((url) => (
                    <div key={url} className="relative h-28 rounded-xl overflow-hidden border border-slate-100">
                      <video src={url} className="w-full h-full object-cover" muted playsInline preload="metadata" />
                      <span className="absolute bottom-1.5 left-1.5 bg-black/60 text-white text-[9px] px-1.5 py-0.5 rounded-full font-semibold">Saved</span>
                      <button onClick={() => removeExistingVideo(url)} className="absolute top-1.5 right-1.5 bg-white/90 hover:bg-white rounded-lg p-1 text-red-500 shadow"><HiOutlineX size={13} /></button>
                    </div>
                  ))}

                  {/* Newly selected videos (not yet uploaded) */}
                  {newVideoFiles.map((v, i) => (
                    <div key={v.preview} className="relative h-28 rounded-xl overflow-hidden border border-indigo-300">
                      <video src={v.preview} className="w-full h-full object-cover" muted playsInline preload="metadata" />
                      <span className="absolute bottom-1.5 left-1.5 bg-black/60 text-white text-[9px] px-1.5 py-0.5 rounded-full font-semibold">
                        {(v.file.size / (1024 * 1024)).toFixed(1)} MB
                      </span>
                      <button onClick={() => removeNewVideo(i)} className="absolute top-1.5 right-1.5 bg-white/90 hover:bg-white rounded-lg p-1 text-red-500 shadow"><HiOutlineX size={13} /></button>
                    </div>
                  ))}

                  {/* Upload tile — shown while there's room left */}
                  {totalVideoCount < MAX_VIDEOS && (
                    <div
                      className="border-2 border-dashed border-slate-200 rounded-xl h-28 flex flex-col items-center justify-center text-slate-400 text-xs cursor-pointer hover:border-indigo-300 hover:text-indigo-400 transition-colors gap-1"
                      onClick={() => videoFileRef.current?.click()}
                    >
                      <HiVideoCamera size={20} />
                      <span>Click to upload</span>
                    </div>
                  )}
                </div>

                <input
                  ref={videoFileRef}
                  type="file"
                  accept="video/*"
                  multiple
                  className="sr-only"
                  onChange={onVideoFilesSelected}
                />

                <p className="text-[10px] text-slate-400">mp4, mov, webm · max 100 MB each</p>
                {newVideoFiles.length > 0 && (
                  <p className="text-[10px] text-slate-400 mt-1">⏳ Large videos may take 15–60 seconds to upload. Please wait after clicking Save.</p>
                )}
              </div>
            )}

            {/* Text position */}
            {showText && (
              <div>
                <label className="text-xs text-slate-500 mb-1.5 block">Text position</label>
                <div className="flex gap-2">
                  {Object.entries(PositionLabel).map(([val, lbl]) => (
                    <button key={val} onClick={() => setForm((p) => ({ ...p, position: val }))} className="px-3 py-1.5 rounded-xl text-xs font-medium border transition-all" style={form.position === val ? { background: "var(--admin-primary)", color: "#fff", borderColor: "transparent" } : { borderColor: "#F6D9E3", color: "#64748B" }}>{lbl}</button>
                  ))}
                </div>
              </div>
            )}

            {/* Image position */}
            {showImages && (
              <div>
                <label className="text-xs text-slate-500 mb-1.5 block">Image position</label>
                <div className="flex gap-2">
                  {Object.entries(PositionLabel).map(([val, lbl]) => (
                    <button key={val} onClick={() => setForm((p) => ({ ...p, imagePosition: val }))} className="px-3 py-1.5 rounded-xl text-xs font-medium border transition-all" style={form.imagePosition === val ? { background: "var(--admin-primary)", color: "#fff", borderColor: "transparent" } : { borderColor: "#F6D9E3", color: "#64748B" }}>{lbl}</button>
                  ))}
                </div>
              </div>
            )}

            {/* Background color */}
            <div>
              <label className="text-xs text-slate-500 mb-1.5 block">Section background color</label>
              <div className="flex items-center gap-3">
                <label className="cursor-pointer">
                  <div className="w-9 h-9 rounded-xl border-2 border-white shadow-md transition-transform hover:scale-110" style={{ background: form.bgColor || "#ffffff" }} />
                  <input type="color" value={form.bgColor || "#ffffff"} onChange={(e) => setForm((p) => ({ ...p, bgColor: e.target.value }))} className="sr-only" />
                </label>
                <span className="text-xs font-mono text-slate-400">{form.bgColor || "default"}</span>
                {form.bgColor && <button onClick={() => setForm((p) => ({ ...p, bgColor: "" }))} className="text-xs text-red-400 hover:text-red-600">✕ Clear</button>}
              </div>
            </div>

            {/* Background image */}
            <div>
              <label className="text-xs text-slate-500 mb-1.5 block">Section background image</label>
              <p className="text-xs text-slate-400 mb-2">Overrides background color if set</p>
              {(bgImagePreview || existingBgImageUrl) ? (
                <div className="relative h-28 rounded-xl overflow-hidden mb-2 border border-slate-100">
                  <img src={bgImagePreview || existingBgImageUrl} alt="background preview" className="w-full h-full object-cover" />
                  <button onClick={removeBgImage} className="absolute top-2 right-2 bg-white/90 hover:bg-white rounded-lg p-1 text-red-500 shadow"><HiOutlineX size={14} /></button>
                </div>
              ) : (
                <div className="border-2 border-dashed border-slate-200 rounded-xl h-24 flex flex-col items-center justify-center text-slate-400 text-sm mb-2 cursor-pointer hover:border-indigo-300 hover:text-indigo-400 transition-colors gap-1" onClick={() => bgFileRef.current?.click()}>
                  <HiOutlinePhotograph size={20} />
                  <span>Click to upload background</span>
                </div>
              )}
              <Btn onClick={() => bgFileRef.current?.click()}><HiOutlineUpload size={14} /> {(bgImagePreview || existingBgImageUrl) ? "Change background" : "Upload background"}</Btn>
              <input ref={bgFileRef} type="file" accept="image/*" className="sr-only" onChange={onBgImageChange} />
            </div>

            {/* Visibility */}
            <div className="flex items-center gap-3">
              <Toggle value={form.isVisible} onChange={(v) => setForm((p) => ({ ...p, isVisible: v }))} />
              <span className="text-sm text-slate-600">Visible on storefront</span>
            </div>

            <div className="flex gap-2">
              <Btn variant="primary" onClick={save} disabled={saving}>
                <HiOutlineCheck size={14} /> {saving ? (newVideoFiles.length > 0 ? "Uploading videos…" : "Saving…") : editId ? "Update" : "Create"}
              </Btn>
              <Btn onClick={resetForm}><HiOutlineX size={14} /> Cancel</Btn>
            </div>
          </div>
        </Card>
      )}

      {sections.length === 0 && !adding && (
        <div className="text-center py-12 text-slate-400 text-sm">No custom sections yet. Add one above.</div>
      )}

      <div className="space-y-3">
        {sections.map((section, idx) => {
          const sectionVideoCount = Array.isArray(section.videoUrls) ? section.videoUrls.length : 0;
          return (
            <Card key={section.id} className="!p-4 !mb-2">
              <div className="flex items-start gap-3">
                {/* Reorder */}
                <div className="flex flex-col gap-0.5 pt-1">
                  <button onClick={() => move(idx, -1)} disabled={idx === 0} className="p-0.5 hover:text-indigo-500 disabled:opacity-20 transition-colors"><HiOutlineChevronUp size={14} /></button>
                  <button onClick={() => move(idx, 1)} disabled={idx === sections.length - 1} className="p-0.5 hover:text-indigo-500 disabled:opacity-20 transition-colors"><HiOutlineChevronDown size={14} /></button>
                </div>

                {/* Thumbnail */}
                {section.type === "video" && sectionVideoCount > 0 ? (
                  <div className="grid grid-cols-2 gap-0.5 w-14 h-14 rounded-xl overflow-hidden shrink-0 border border-slate-100 bg-black relative">
                    {section.videoUrls.slice(0, 4).map((url, i) => (
                      <video key={i} src={url} className="w-full h-full object-cover opacity-70" muted playsInline preload="metadata" />
                    ))}
                    <HiVideoCamera className="absolute inset-0 m-auto text-white" size={16} />
                  </div>
                ) : (section.imageUrl || section.image2Url || section.image3Url || section.image4Url) ? (
                  <div className="grid grid-cols-2 gap-0.5 w-14 h-14 rounded-xl overflow-hidden shrink-0 border border-slate-100">
                    {[section.imageUrl, section.image2Url, section.image3Url, section.image4Url].filter(Boolean).slice(0, 4).map((url, i) => (
                      <img key={i} src={url} alt="" className="w-full h-full object-cover" />
                    ))}
                  </div>
                ) : (
                  <div className="w-14 h-14 rounded-xl bg-slate-100 flex items-center justify-center text-slate-300 shrink-0">
                    <HiOutlinePhotograph size={20} />
                  </div>
                )}

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <Badge color="slate">{SectionTypeLabel[section.type] || section.type}</Badge>
                    {section.type !== "video" && <Badge color="slate">{PositionLabel[section.position] || "Center"}</Badge>}
                    <Badge color={section.isVisible ? "green" : "red"}>{section.isVisible ? "Visible" : "Hidden"}</Badge>
                    {section.bgColor && <span className="w-4 h-4 rounded-full border border-slate-200" style={{ background: section.bgColor }} title={`Background: ${section.bgColor}`} />}
                    {sectionVideoCount > 0 && <Badge color="indigo">{sectionVideoCount} video{sectionVideoCount > 1 ? "s" : ""}</Badge>}
                  </div>
                  <p className="text-sm font-semibold truncate">{section.title || "(No title)"}</p>
                  {section.body && <p className="text-xs text-slate-400 line-clamp-2 mt-0.5">{section.body}</p>}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 shrink-0">
                  <button onClick={() => toggleVisible(section)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400" title={section.isVisible ? "Hide" : "Show"}>
                    {section.isVisible ? <HiOutlineEye size={16} /> : <HiOutlineEyeOff size={16} />}
                  </button>
                  <button onClick={() => startEdit(section)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400" title="Edit"><HiOutlinePencil size={16} /></button>
                  <button onClick={() => remove(section.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-400" title="Delete"><HiOutlineTrash size={16} /></button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

// ══════════════════════════════════════════════════════════════════════════════
//  MAIN CUSTOMIZER PAGE
// ══════════════════════════════════════════════════════════════════════════════

const TABS = [
  { id: "logo",     label: "Logo & Brand",  icon: HiOutlineColorSwatch },
  { id: "nav",      label: "Navigation",    icon: HiOutlineMenu },
  { id: "footer",   label: "Footer",        icon: HiOutlineViewGrid },
  { id: "sections", label: "Page Sections", icon: HiOutlineViewGrid },
];

const Customizer = () => {
  const [tab, setTab] = useState("logo");

  return (
    <div className="min-h-screen p-8" style={{ background: "var(--admin-dash-bg)" }}>
      <div className="mb-6">
        <h1 className="text-3xl font-bold font-display">Storefront Customizer</h1>
        <p className="text-sm text-slate-500 mt-1">Manage logo, navigation, footer sections, and custom page content.</p>
      </div>
      <div className="flex gap-1 mb-8 bg-slate-100 p-1 rounded-xl w-fit flex-wrap">
        {TABS.map(({ id, label }) => (
          <button key={id} onClick={() => setTab(id)} className="px-5 py-2 rounded-lg text-sm font-medium transition-all" style={tab === id ? { background: "var(--admin-primary)", color: "#fff" } : { color: "#64748B" }}>
            {label}
          </button>
        ))}
      </div>
      {tab === "logo"     && <LogoManager />}
      {tab === "nav"      && <NavManager />}
      {tab === "footer"   && <FooterManager />}
      {tab === "sections" && <PageSectionsManager />}
    </div>
  );
};

export default Customizer;