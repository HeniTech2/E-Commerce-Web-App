import { useState, useRef } from "react";
import { useTheme, AVAILABLE_FONTS } from "../context/ThemeContext";
import { getAdminToken } from "../../lib/tokens";
import { PageHeader, Toggle } from "../components/AdminUI";
import {
  HiOutlineColorSwatch,
  HiOutlinePhotograph,
  HiOutlineAdjustments,
  HiOutlineCog,
  HiOutlineRefresh,
  HiOutlineCheck,
  HiOutlineUpload,
  HiOutlineGlobe,
  HiOutlineSpeakerphone,
  HiOutlineTemplate,
  HiOutlinePencil,
  HiOutlineMenuAlt2,
} from "react-icons/hi";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

// Image-type setting keys (stored as multipart uploads, not JSON body)
const IMAGE_KEYS = new Set([
  "logoUrl",
  "bgImageUrl",
  "storefrontBgUrl",
  "heroBannerUrl",
  "heroSectionBg",
  "categorySectionBg",
  "featuredSectionBg",
  "paymentSectionBg",
  "newsletterSectionBg",
]);

// ── Reusable sub-components ───────────────────────────────────────────────────

const Section = ({ icon: Icon, title, subtitle, children }) => (
  <section className="adm-card mb-6 p-5 md:p-6">
    <div className="mb-5 flex items-center gap-3">
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
        style={{ background: "color-mix(in srgb, var(--admin-primary) 14%, white)", color: "var(--admin-primary)" }}
      >
        <Icon size={20} />
      </span>
      <div>
        <h2 className="font-display text-lg font-semibold text-ink">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-stone">{subtitle}</p>}
      </div>
    </div>
    {children}
  </section>
);

const ColorRow = ({ label, value, onChange }) => (
  <div className="flex items-center justify-between border-b border-border/60 py-3 last:border-0">
    <span className="text-sm text-ink2">{label}</span>
    <div className="flex items-center gap-3">
      <span className="font-mono text-xs uppercase text-stone">{value}</span>
      <label className="cursor-pointer">
        <div
          className="h-9 w-9 rounded-xl border-2 border-white shadow-soft transition-transform hover:scale-110"
          style={{ background: value }}
        />
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="sr-only" />
      </label>
    </div>
  </div>
);

const Field = ({ label, hint, children }) => (
  <div>
    <p className="mb-1.5 text-xs font-semibold text-ink2">{label}</p>
    {children}
    {hint && <p className="mt-1 text-[11px] text-stone">{hint}</p>}
  </div>
);

const Input = ({ value, onChange, placeholder }) => (
  <input
    value={value ?? ""}
    onChange={(e) => onChange(e.target.value)}
    placeholder={placeholder}
    className="yuna-input text-sm"
  />
);

const Textarea = ({ value, onChange, placeholder, rows = 3 }) => (
  <textarea
    value={value ?? ""}
    onChange={(e) => onChange(e.target.value)}
    placeholder={placeholder}
    rows={rows}
    className="yuna-input resize-none text-sm"
  />
);

const ImageUploadBox = ({ label, hint, value, uploading, onUpload, onRemove }) => {
  const ref = useRef();
  return (
    <div>
      {value ? (
        <div className="relative mb-3 h-32 overflow-hidden rounded-2xl border border-border">
          <img src={value} alt={label} className="h-full w-full object-cover" />
          <div className="absolute inset-0 flex items-center justify-center bg-black/30">
            <span className="text-xs font-medium text-white">{label}</span>
          </div>
        </div>
      ) : (
        <div className="mb-3 flex h-32 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-border bg-blush text-sm text-stone">
          <HiOutlinePhotograph size={24} className="text-stoneLight" />
          <span>No image set</span>
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => ref.current?.click()}
          disabled={uploading}
          className="btn-outline-rose !px-4 !py-2 text-sm disabled:opacity-50"
        >
          <HiOutlineUpload size={15} />
          {uploading ? "Uploading..." : "Upload image"}
        </button>
        <input
          ref={ref}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => e.target.files[0] && onUpload(e.target.files[0])}
        />
        {value && (
          <button
            type="button"
            onClick={onRemove}
            className="rounded-full border border-danger/30 px-4 py-2 text-sm font-medium text-danger transition-colors hover:bg-danger/10"
          >
            Remove
          </button>
        )}
      </div>
      {hint && <p className="mt-2 text-[11px] text-stone">{hint}</p>}
    </div>
  );
};

// ── Section BG editor (image + color for one section) ────────────────────────
const SectionBgEditor = ({ label, bgKey, colorKey, theme, handle, uploadFile, uploading }) => (
  <div className="mb-4 rounded-2xl border border-border bg-blush/50 p-4">
    <p className="mb-3 font-display text-base font-semibold text-ink">{label}</p>
    <div className="mb-3">
      <p className="mb-2 text-xs font-semibold text-ink2">Background color</p>
      <div className="flex items-center gap-3">
        <label className="cursor-pointer">
          <div
            className="h-9 w-9 rounded-xl border-2 border-white shadow-soft transition-transform hover:scale-110"
            style={{ background: theme[colorKey] || "#ffffff" }}
          />
          <input
            type="color"
            value={theme[colorKey] || "#ffffff"}
            onChange={(e) => handle(colorKey)(e.target.value)}
            className="sr-only"
          />
        </label>
        <span className="font-mono text-xs uppercase text-stone">{theme[colorKey] || "#ffffff"}</span>
        {theme[colorKey] && (
          <button type="button" onClick={() => handle(colorKey)("")} className="text-xs text-danger hover:underline">
            ✕ Clear
          </button>
        )}
      </div>
    </div>
    <Field label="Background image" hint="Overrides color if set">
      <ImageUploadBox
        label={label}
        value={theme[bgKey] || ""}
        uploading={uploading}
        onUpload={(file) => uploadFile(file, bgKey)}
        onRemove={() => handle(bgKey)("")}
      />
    </Field>
  </div>
);

const Slider = ({ min, max, step, value, onChange }) => (
  <input
    type="range"
    min={min}
    max={max}
    step={step}
    value={value}
    onChange={onChange}
    className="w-full"
    style={{ accentColor: "var(--admin-primary)" }}
  />
);

const FontSelect = ({ value, onChange }) => (
  <select value={value} onChange={(e) => onChange(e.target.value)} className="yuna-input text-sm">
    {AVAILABLE_FONTS.map((f) => (
      <option key={f} value={f}>
        {f}
      </option>
    ))}
  </select>
);

const PreviewCard = ({ title, children }) => (
  <div className="adm-card p-5">
    <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-stone">{title}</p>
    {children}
  </div>
);

// ── Tab bar ───────────────────────────────────────────────────────────────────

const TABS = [
  { id: "admin", label: "Admin Panel" },
  { id: "storefront", label: "Storefront" },
];

// ── Main component ────────────────────────────────────────────────────────────

const Settings = () => {
  const { theme, updateTheme, resetTheme } = useTheme();
  const [saved, setSaved] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [tab, setTab] = useState("admin");
  const logoRef = useRef();

  const handle = (key) => (val) => {
    updateTheme(key, val);
    setSaved(false);
    // If clearing an image key, delete it from the server too
    if (val === "" && IMAGE_KEYS.has(key)) {
      fetch(`${BASE_URL}/api/content/remove`, {
        method: "POST",
        headers: { "Content-Type": "application/json", token: getAdminToken() },
        body: JSON.stringify({ key: `admin_${key}` }),
      }).catch(() => {});
    }
  };

  const handleSaveAll = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const uploadFile = async (file, settingKey) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      formData.append("key", `admin_${settingKey}`);
      formData.append("title", settingKey);
      const token = getAdminToken();
      const res = await fetch(`${BASE_URL}/api/content/save`, {
        method: "POST",
        headers: { token },
        body: formData,
      });
      const data = await res.json();
      if (data.success && data.content?.image) {
        await updateTheme(settingKey, data.content.image);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen p-4 md:p-8" style={{ background: "var(--admin-dash-bg)" }}>
      <PageHeader
        title="Appearance Settings"
        subtitle="Customize your admin panel and storefront — changes apply instantly."
      >
        <button type="button" onClick={resetTheme} className="btn-outline-rose !px-4 !py-2 text-sm">
          <HiOutlineRefresh size={16} /> Reset defaults
        </button>
        <button type="button" onClick={handleSaveAll} className="btn-rose !px-5 !py-2 text-sm">
          {saved ? (
            <>
              <HiOutlineCheck size={16} /> Saved!
            </>
          ) : (
            "Save settings"
          )}
        </button>
      </PageHeader>

      {/* Tabs */}
      <div className="mb-8 flex w-fit gap-1 rounded-full border border-border bg-white p-1 shadow-card">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-full px-5 py-2 text-sm font-semibold transition-all ${
              tab === t.id ? "text-white shadow-soft" : "text-stone hover:text-primary"
            }`}
            style={tab === t.id ? { background: "var(--admin-primary)" } : undefined}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ══════════════════════════════════════════════════════════
          ADMIN PANEL TAB
      ══════════════════════════════════════════════════════════ */}
      {tab === "admin" && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* LEFT */}
          <div>
            <Section icon={HiOutlineCog} title="Brand & Identity">
              <div className="space-y-4">
                <Field label="Store name">
                  <Input value={theme.brandName} onChange={handle("brandName")} placeholder="Yuna" />
                </Field>
                <Field label="Welcome message">
                  <Input value={theme.welcomeMsg} onChange={handle("welcomeMsg")} placeholder="Welcome back 👋" />
                </Field>
                <Field label="Logo">
                  <div className="flex flex-wrap items-center gap-4">
                    {theme.logoUrl ? (
                      <img
                        src={theme.logoUrl}
                        alt="logo"
                        className="h-14 w-14 rounded-2xl border border-border bg-blush object-contain"
                      />
                    ) : (
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-dashed border-border bg-blush text-xs text-stone">
                        No logo
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => logoRef.current?.click()}
                      disabled={uploading}
                      className="btn-outline-rose !px-4 !py-2 text-sm disabled:opacity-50"
                    >
                      <HiOutlineUpload size={15} />
                      {uploading ? "Uploading..." : "Upload logo"}
                    </button>
                    <input
                      ref={logoRef}
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => e.target.files[0] && uploadFile(e.target.files[0], "logoUrl")}
                    />
                    {theme.logoUrl && (
                      <button type="button" onClick={() => handle("logoUrl")("")} className="text-xs text-danger hover:underline">
                        Remove
                      </button>
                    )}
                  </div>
                </Field>
              </div>
            </Section>

            <Section icon={HiOutlineColorSwatch} title="Colors">
              <ColorRow label="Primary color" value={theme.primaryColor} onChange={handle("primaryColor")} />
              <ColorRow label="Accent color" value={theme.accentColor} onChange={handle("accentColor")} />
              <ColorRow label="Sidebar background" value={theme.sidebarBg} onChange={handle("sidebarBg")} />
              <ColorRow label="Sidebar text" value={theme.sidebarText} onChange={handle("sidebarText")} />
              <ColorRow label="Dashboard background" value={theme.dashboardBg} onChange={handle("dashboardBg")} />
              <ColorRow label="Card background" value={theme.cardBg} onChange={handle("cardBg")} />
            </Section>

            <Section icon={HiOutlineAdjustments} title="Typography">
              <div className="space-y-5">
                <Field label="Font family">
                  <FontSelect value={theme.fontFamily} onChange={handle("fontFamily")} />
                  <p className="mt-2 text-base text-ink" style={{ fontFamily: theme.fontFamily }}>
                    Preview: The quick brown fox jumps over the lazy dog.
                  </p>
                </Field>
                <Field label={`Base font size: ${theme.fontSize}px`}>
                  <Slider min="12" max="18" step="1" value={theme.fontSize} onChange={(e) => handle("fontSize")(e.target.value)} />
                  <div className="mt-1 flex justify-between text-[11px] text-stone">
                    <span>12px (Small)</span>
                    <span>18px (Large)</span>
                  </div>
                </Field>
                <Field label={`Border radius: ${theme.borderRadius}px`}>
                  <Slider min="0" max="24" step="2" value={theme.borderRadius} onChange={(e) => handle("borderRadius")(e.target.value)} />
                  <div className="mt-2 flex gap-3">
                    {[0, 6, 12, 24].map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => handle("borderRadius")(String(r))}
                        className="h-8 w-12 border-2 text-xs transition-all"
                        style={{
                          borderRadius: `${r}px`,
                          borderColor: String(theme.borderRadius) === String(r) ? "var(--admin-primary)" : "#F6D9E3",
                          color: String(theme.borderRadius) === String(r) ? "var(--admin-primary)" : "#C9A9B7",
                        }}
                      >
                        {r}px
                      </button>
                    ))}
                  </div>
                </Field>
              </div>
            </Section>
          </div>

          {/* RIGHT */}
          <div>
            <Section icon={HiOutlineGlobe} title="Storefront background" subtitle="Shown to customers on all pages">
              <div className="space-y-4">
                <ImageUploadBox
                  label="Storefront background"
                  hint="Recommended: 1920×1080px."
                  value={theme.storefrontBgUrl}
                  uploading={uploading}
                  onUpload={(file) => uploadFile(file, "storefrontBgUrl")}
                  onRemove={() => handle("storefrontBgUrl")("")}
                />
                {theme.storefrontBgUrl && (
                  <Field
                    label={`Overlay opacity: ${Math.round((theme.storefrontBgOverlay ?? 0.35) * 100)}%`}
                    hint="White overlay so text stays readable"
                  >
                    <Slider
                      min="0"
                      max="0.9"
                      step="0.05"
                      value={theme.storefrontBgOverlay ?? 0.35}
                      onChange={(e) => handle("storefrontBgOverlay")(parseFloat(e.target.value))}
                    />
                    <div className="mt-1 flex justify-between text-[11px] text-stone">
                      <span>0% (full image)</span>
                      <span>90% (almost white)</span>
                    </div>
                  </Field>
                )}
              </div>
            </Section>

            <Section icon={HiOutlinePhotograph} title="Admin panel background" subtitle="Only visible to you">
              <ImageUploadBox
                label="Admin background"
                hint="Recommended: 1920×1080px, max 2MB."
                value={theme.bgImageUrl}
                uploading={uploading}
                onUpload={(file) => uploadFile(file, "bgImageUrl")}
                onRemove={() => handle("bgImageUrl")("")}
              />
            </Section>

            {/* Live preview */}
            <PreviewCard title="Live preview">
              <div className="relative mb-3 overflow-hidden rounded-2xl" style={{ height: 120 }}>
                {theme.storefrontBgUrl ? (
                  <>
                    <img src={theme.storefrontBgUrl} alt="bg" className="h-full w-full object-cover" />
                    <div className="absolute inset-0" style={{ background: `rgba(255,255,255,${theme.storefrontBgOverlay ?? 0.35})` }} />
                  </>
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-blush text-xs text-stone">
                    No storefront background
                  </div>
                )}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center">
                    <p className="text-sm font-bold text-ink" style={{ fontFamily: theme.fontFamily }}>
                      {theme.brandName}
                    </p>
                    <p className="text-xs text-stone">Your storefront</p>
                  </div>
                </div>
              </div>
              <div className="p-4" style={{ background: "var(--admin-sidebar-bg)", borderRadius: "var(--admin-radius)" }}>
                <div className="mb-2 flex items-center gap-2">
                  {theme.logoUrl ? (
                    <img src={theme.logoUrl} alt="logo" className="h-6 w-6 rounded-lg object-contain" />
                  ) : (
                    <div
                      className="flex h-6 w-6 items-center justify-center rounded-lg text-xs font-bold text-white"
                      style={{ background: "var(--admin-primary)" }}
                    >
                      {theme.brandName?.charAt(0) || "Y"}
                    </div>
                  )}
                  <span
                    className="text-xs font-bold"
                    style={{ color: "var(--admin-sidebar-text)", fontFamily: "var(--admin-font)" }}
                  >
                    {theme.brandName}
                  </span>
                </div>
                {["Dashboard", "Products", "Settings"].map((item, i) => (
                  <div
                    key={item}
                    className="mb-1 px-3 py-1 text-xs"
                    style={{
                      background: i === 0 ? "var(--admin-primary)" : "transparent",
                      color: i === 0 ? "#fff" : "var(--admin-sidebar-text)",
                      fontFamily: "var(--admin-font)",
                      opacity: i === 0 ? 1 : 0.6,
                      borderRadius: "var(--admin-radius)",
                    }}
                  >
                    {item}
                  </div>
                ))}
              </div>
            </PreviewCard>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          STOREFRONT TAB
      ══════════════════════════════════════════════════════════ */}
      {tab === "storefront" && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* LEFT */}
          <div>
            {/* Announcement bar */}
            <Section icon={HiOutlineSpeakerphone} title="Announcement Bar" subtitle="Shown at the very top of every page">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-ink2">Enable announcement bar</span>
                  <Toggle
                    checked={!!theme.announcementEnabled}
                    onChange={(v) => handle("announcementEnabled")(v)}
                    label="Enable announcement bar"
                  />
                </div>
                {theme.announcementEnabled && (
                  <>
                    <Field label="Message">
                      <Input
                        value={theme.announcementText}
                        onChange={handle("announcementText")}
                        placeholder="Free shipping on orders over 500 ETB 🎉"
                      />
                    </Field>
                    <div className="grid gap-x-4 sm:grid-cols-2">
                      <ColorRow label="Background" value={theme.announcementBg} onChange={handle("announcementBg")} />
                      <ColorRow label="Text color" value={theme.announcementColor} onChange={handle("announcementColor")} />
                    </div>
                    <div
                      className="rounded-xl px-4 py-2.5 text-center text-sm font-medium"
                      style={{ background: theme.announcementBg, color: theme.announcementColor }}
                    >
                      {theme.announcementText || "Your message here"}
                    </div>
                  </>
                )}
              </div>
            </Section>

            {/* Navbar colors */}
            <Section icon={HiOutlineMenuAlt2} title="Navbar" subtitle="Customer-facing navigation bar">
              <ColorRow label="Navbar background" value={theme.navBg || "#FFFFFF"} onChange={handle("navBg")} />
              <ColorRow label="Navbar text color" value={theme.navText || "#3B2430"} onChange={handle("navText")} />
              <ColorRow label="Nav link color" value={theme.navLinkColor || "#3B2430"} onChange={handle("navLinkColor")} />
              <ColorRow label="Nav link hover color" value={theme.navLinkHover || "#D6618A"} onChange={handle("navLinkHover")} />
              {/* Live mini preview */}
              <div
                className="mt-4 flex items-center justify-between rounded-xl px-4 py-3"
                style={{ background: theme.navBg || "#FFFFFF", border: "1px solid #F6D9E3" }}
              >
                <span className="text-sm font-bold" style={{ color: theme.navText || "#3B2430" }}>
                  {theme.brandName || "Yuna"}
                </span>
                <div className="flex gap-4">
                  {["Home", "Shop", "About"].map((l, i) => (
                    <span
                      key={l}
                      className="text-xs font-medium"
                      style={{ color: i === 0 ? theme.navLinkHover || "#D6618A" : theme.navLinkColor || "#3B2430" }}
                    >
                      {l}
                    </span>
                  ))}
                </div>
              </div>
            </Section>

            {/* Hero content */}
            <Section icon={HiOutlinePencil} title="Hero Section" subtitle="The big banner customers see first">
              <div className="space-y-4">
                <Field label="Badge text" hint="Small pill above the headline">
                  <Input value={theme.heroBadge} onChange={handle("heroBadge")} placeholder="Addis Ababa · New for 2026" />
                </Field>
                <Field label="Headline">
                  <Input value={theme.heroTitle} onChange={handle("heroTitle")} placeholder="Everything from the market," />
                </Field>
                <Field label="Headline accent" hint="Second part shown in primary color">
                  <Input value={theme.heroTitleAccent} onChange={handle("heroTitleAccent")} placeholder="nothing like the market." />
                </Field>
                <Field label="Subtitle">
                  <Textarea value={theme.heroSubtitle} onChange={handle("heroSubtitle")} placeholder="Short description under the headline" />
                </Field>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Primary button">
                    <Input value={theme.heroPrimaryBtn} onChange={handle("heroPrimaryBtn")} placeholder="Browse products" />
                  </Field>
                  <Field label="Secondary button">
                    <Input value={theme.heroSecondaryBtn} onChange={handle("heroSecondaryBtn")} placeholder="Our story" />
                  </Field>
                </div>
              </div>
            </Section>

            {/* Section titles */}
            <Section icon={HiOutlineTemplate} title="Section Titles">
              <div className="space-y-4">
                <Field label="Featured products heading">
                  <Input value={theme.featuredTitle} onChange={handle("featuredTitle")} placeholder="Best pickings this week" />
                </Field>
                <Field label="Categories heading">
                  <Input value={theme.categoryTitle} onChange={handle("categoryTitle")} placeholder="Browse by category" />
                </Field>
              </div>
            </Section>
          </div>

          {/* RIGHT */}
          <div>
            {/* Storefront Colors & Fonts */}
            <Section icon={HiOutlineColorSwatch} title="Storefront Colors & Fonts" subtitle="Applied on the customer-facing site">
              <ColorRow label="Primary color" value={theme.sfPrimaryColor} onChange={handle("sfPrimaryColor")} />
              <div className="py-3">
                <Field label="Font family">
                  <FontSelect value={theme.sfFontFamily} onChange={handle("sfFontFamily")} />
                  <p className="mt-2 text-base text-ink" style={{ fontFamily: theme.sfFontFamily }}>
                    Preview: The quick brown fox jumps over the lazy dog.
                  </p>
                </Field>
              </div>
            </Section>

            {/* Hero Banner Image */}
            <Section icon={HiOutlinePhotograph} title="Hero Banner Image" subtitle="Shown on the right side of your hero section">
              <ImageUploadBox
                label="Hero banner"
                hint="Recommended: 800×600px. Replaces the product grid preview in the hero."
                value={theme.heroBannerUrl}
                uploading={uploading}
                onUpload={(file) => uploadFile(file, "heroBannerUrl")}
                onRemove={() => handle("heroBannerUrl")("")}
              />
            </Section>

            {/* Per-section backgrounds */}
            <Section icon={HiOutlineGlobe} title="Section Backgrounds" subtitle="Set a background image or color for each storefront section">
              <SectionBgEditor label="Hero Section" bgKey="heroSectionBg" colorKey="heroSectionColor" theme={theme} handle={handle} uploadFile={uploadFile} uploading={uploading} />
              <SectionBgEditor label="Categories Section" bgKey="categorySectionBg" colorKey="categorySectionColor" theme={theme} handle={handle} uploadFile={uploadFile} uploading={uploading} />
              <SectionBgEditor label="Bestsellers Section" bgKey="featuredSectionBg" colorKey="featuredSectionColor" theme={theme} handle={handle} uploadFile={uploadFile} uploading={uploading} />
              <SectionBgEditor label="Payment Strip" bgKey="paymentSectionBg" colorKey="paymentSectionColor" theme={theme} handle={handle} uploadFile={uploadFile} uploading={uploading} />
              <SectionBgEditor label="Newsletter Section" bgKey="newsletterSectionBg" colorKey="newsletterSectionColor" theme={theme} handle={handle} uploadFile={uploadFile} uploading={uploading} />
            </Section>

            {/* Live storefront preview */}
            <PreviewCard title="Hero preview">
              <div
                className="relative overflow-hidden rounded-2xl p-5"
                style={{
                  background: theme.heroSectionBg
                    ? `url('${theme.heroSectionBg}') center/cover`
                    : theme.heroSectionColor ||
                      (theme.storefrontBgUrl
                        ? `linear-gradient(rgba(255,255,255,${theme.storefrontBgOverlay ?? 0.35}), rgba(255,255,255,${theme.storefrontBgOverlay ?? 0.35})), url('${theme.storefrontBgUrl}') center/cover`
                        : "#FFF7FA"),
                  fontFamily: theme.sfFontFamily,
                }}
              >
                {theme.announcementEnabled && (
                  <div
                    className="mb-3 rounded-lg py-1.5 text-center text-xs font-medium"
                    style={{ background: theme.announcementBg, color: theme.announcementColor }}
                  >
                    {theme.announcementText}
                  </div>
                )}
                <div
                  className="mb-2 inline-block rounded-full px-2 py-1 text-xs font-semibold"
                  style={{ background: `${theme.sfPrimaryColor}20`, color: theme.sfPrimaryColor }}
                >
                  {theme.heroBadge || "Badge text"}
                </div>
                <p className="text-base font-bold leading-snug text-ink">
                  {theme.heroTitle || "Headline"}{" "}
                  <span style={{ color: theme.sfPrimaryColor }}>{theme.heroTitleAccent || "accent"}</span>
                </p>
                <p className="mt-1 line-clamp-2 text-xs text-stone">{theme.heroSubtitle}</p>
                <div className="mt-3 flex gap-2">
                  <span
                    className="rounded-full px-3 py-1.5 text-xs font-semibold text-white"
                    style={{ background: theme.sfPrimaryColor }}
                  >
                    {theme.heroPrimaryBtn || "Primary"}
                  </span>
                  <span className="rounded-full border border-border bg-white px-3 py-1.5 text-xs font-semibold text-ink2">
                    {theme.heroSecondaryBtn || "Secondary"}
                  </span>
                </div>
              </div>
            </PreviewCard>
          </div>
        </div>
      )}
    </div>
  );
};

export default Settings;