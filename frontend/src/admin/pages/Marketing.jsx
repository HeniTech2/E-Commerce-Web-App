import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { HiOutlineTag, HiOutlineSpeakerphone, HiOutlineColorSwatch } from "react-icons/hi";
import { useTheme } from "../context/ThemeContext";
import { getCoupons } from "../../api";
import { PageHeader, Card, Field, Toggle, StatTile } from "../components/AdminUI";

// Marketing = the things that bring shoppers in: the announcement bar on top of the
// store, the hero headline, and your discount codes. Everything saves instantly.
const Marketing = () => {
  const { theme, updateTheme } = useTheme();
  const [activeCoupons, setActiveCoupons] = useState(0);

  useEffect(() => {
    getCoupons().then((d) => {
      if (d.success) setActiveCoupons(d.coupons.filter((c) => c.active).length);
    });
  }, []);

  const set = (key) => (e) => updateTheme(key, e.target.value);
  const saved = () => toast.success("Saved — your store is updated");

  return (
    <div className="p-4 md:p-8">
      <PageHeader title="Marketing" subtitle="Promote your store with banners, headlines and discount codes." />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatTile icon={HiOutlineTag} label="Active coupons" value={activeCoupons} />
        <StatTile icon={HiOutlineSpeakerphone} label="Announcement bar" value={theme.announcementEnabled ? "On" : "Off"} />
        <Link to="/admin/coupons" className="adm-card flex items-center justify-center gap-2 p-4 text-sm font-semibold text-primary hover:bg-blush">
          <HiOutlineTag size={18} /> Manage coupons
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Announcement bar">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-ink2">Show on top of the store</span>
              <Toggle
                checked={!!theme.announcementEnabled}
                onChange={(v) => { updateTheme("announcementEnabled", v); saved(); }}
                label="Show announcement bar"
              />
            </div>
            <Field label="Message">
              <input className="yuna-input" value={theme.announcementText || ""} onChange={set("announcementText")} placeholder="Get 20% off your first order — use code YUNA20" />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Background">
                <input type="color" className="h-10 w-full cursor-pointer rounded-xl border border-border bg-white p-1" value={theme.announcementBg || "#D6618A"} onChange={set("announcementBg")} />
              </Field>
              <Field label="Text color">
                <input type="color" className="h-10 w-full cursor-pointer rounded-xl border border-border bg-white p-1" value={theme.announcementColor || "#FFFFFF"} onChange={set("announcementColor")} />
              </Field>
            </div>
            <div
              className="rounded-xl px-4 py-2 text-center text-sm font-medium"
              style={{ background: theme.announcementBg || "#D6618A", color: theme.announcementColor || "#fff", opacity: theme.announcementEnabled ? 1 : 0.45 }}
            >
              {theme.announcementText || "Your announcement shows here"}
            </div>
          </div>
        </Card>

        <Card title="Home page headline">
          <div className="space-y-4">
            <Field label="Headline">
              <input className="yuna-input" value={theme.heroTitle || ""} onChange={set("heroTitle")} placeholder="Discover Your" />
            </Field>
            <Field label="Highlighted words">
              <input className="yuna-input" value={theme.heroTitleAccent || ""} onChange={set("heroTitleAccent")} placeholder="Perfect Style" />
            </Field>
            <Field label="Sub-headline">
              <textarea rows={2} className="yuna-input" value={theme.heroSubtitle || ""} onChange={set("heroSubtitle")} />
            </Field>
            <Field label="Button text">
              <input className="yuna-input" value={theme.heroPrimaryBtn || ""} onChange={set("heroPrimaryBtn")} placeholder="Shop Now" />
            </Field>
            <Link to="/admin/customizer" className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
              <HiOutlineColorSwatch size={18} /> Need more? Open the full Customizer
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Marketing;