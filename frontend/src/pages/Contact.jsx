import { useState } from "react";
import {
  HiOutlineLocationMarker,
  HiOutlinePhone,
  HiOutlineMail,
  HiOutlineClock, // NEW
  HiOutlineTruck, // NEW
  HiOutlineRefresh, // NEW
  HiOutlineCreditCard, // NEW
  HiOutlineSparkles, // NEW
  HiCheck,
  HiArrowRight,
} from "react-icons/hi";
import { api } from "../api";
import { YunaFlower } from "../components/YunaLogo";
import { LIMITS, cleanLine, emailError, messageError, nameError, normalizeEmail } from "../lib/validate";

// Your real contact details. Keep the hours in sync with the footer.
const CONTACT = {
  email: "henoka858@gmail.com",
  phone: "0925 325 154",
  phoneLink: "+251925325154",
  location: "Ayat Adebabay, Addis Ababa, Ethiopia",
  hours: "Mon–Sat, 9:00–18:00",
};

// NEW: shop promises shown under the contact details.
const PROMISES = [
  { icon: HiOutlineTruck, text: "Flat ETB 150 delivery" },
  { icon: HiOutlineRefresh, text: "7-day easy exchange" },
  { icon: HiOutlineCreditCard, text: "Pay with Chapa, telebirr, CBE or cash on delivery" },
  { icon: HiOutlineSparkles, text: "New arrivals every week" },
];

const Contact = () => {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [status, setStatus] = useState("idle"); // idle | loading | success | error
  const [errorMsg, setErrorMsg] = useState("");

  const details = [
    { icon: HiOutlineMail, label: "Email", value: CONTACT.email, href: `mailto:${CONTACT.email}` },
    { icon: HiOutlinePhone, label: "Phone", value: CONTACT.phone, href: `tel:${CONTACT.phoneLink}` },
    { icon: HiOutlineLocationMarker, label: "Location", value: CONTACT.location },
    { icon: HiOutlineClock, label: "Opening hours", value: CONTACT.hours },
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();

    const payload = { name: cleanLine(form.name), email: normalizeEmail(form.email), message: form.message.trim() };
    const problem = nameError(payload.name) || emailError(payload.email) || messageError(payload.message);
    if (problem) {
      setStatus("error");
      setErrorMsg(problem);
      return;
    }

    setStatus("loading");
    setErrorMsg("");
    try {
      const data = await api("/api/user/contact", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      if (data.success) {
        setStatus("success");
        setForm({ name: "", email: "", message: "" });
      } else {
        setStatus("error");
        setErrorMsg(data.message || "Something went wrong.");
      }
    } catch {
      setStatus("error");
      setErrorMsg("Something went wrong. Please try again.");
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 md:px-8 md:py-14">
      <div className="grid gap-8 md:grid-cols-2 md:gap-12">
        {/* Left: details */}
        <div className="relative overflow-hidden rounded-3xl bg-blush-gradient p-6 md:p-10">
          <div className="pointer-events-none absolute -bottom-10 -right-10 opacity-30">
            <YunaFlower size={220} color="#F4B6CB" center="#FFF1F5" />
          </div>
          <div className="relative">
            <h1 className="font-display text-4xl font-medium text-ink md:text-5xl">Contact Us</h1>
            <p className="mb-8 mt-3 text-stone">We'd love to hear from you!</p>

            <div className="space-y-4">
              {details.map(({ icon: Icon, label, value, href }) => (
                <div key={label} className="flex items-center gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white shadow-card">
                    <Icon className="text-primary" size={20} />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-ink">{label}</p>
                    {href ? (
                      <a href={href} className="text-sm text-stone hover:text-primary hover:underline">
                        {value}
                      </a>
                    ) : (
                      <p className="text-sm text-stone">{value}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* NEW: shop promises */}
            <div className="mt-8 border-t border-primary/15 pt-6">
              <h2 className="mb-3 font-display text-lg font-semibold text-ink">Good to know</h2>
              <ul className="space-y-3">
                {PROMISES.map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-center gap-3 text-sm text-ink2">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-primary shadow-card">
                      <Icon size={16} />
                    </span>
                    {text}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Right: form */}
        <form
          className="h-fit space-y-4 rounded-3xl border border-border bg-white p-6 shadow-card md:p-8"
          onSubmit={handleSubmit}
        >
          <h2 className="font-display text-xl font-semibold text-ink">Send us a message</h2>

          {status === "success" && (
            <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 px-4 py-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-green-100">
                <HiCheck className="text-green-600" size={18} />
              </div>
              <div>
                <p className="text-sm font-semibold text-green-800">Message sent!</p>
                <p className="text-xs text-green-600">We'll get back to you within 24 hours.</p>
              </div>
            </div>
          )}

          {status === "error" && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {errorMsg}
            </div>
          )}

          <input
            required
            placeholder="Your name"
            maxLength={LIMITS.name.max}
            className="yuna-input"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          />
          <input
            required
            type="email"
            placeholder="Email"
            maxLength={LIMITS.email.max}
            className="yuna-input"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
          />
          <textarea
            required
            placeholder="Message"
            rows={5}
            maxLength={LIMITS.message.max}
            className="yuna-input"
            value={form.message}
            onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
          />
          <p className="-mt-2 text-right text-xs text-stoneLight">
            {form.message.length} / {LIMITS.message.max}
          </p>
          <button type="submit" disabled={status === "loading"} className="btn-rose w-full !py-3.5 text-sm">
            {status === "loading" ? "Sending…" : "Send Message"}
            {status !== "loading" && <HiArrowRight />}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Contact;