import { useState } from "react";
import { Link } from "react-router-dom";
import {
  HiOutlineLocationMarker,
  HiOutlinePhone,
  HiOutlineMail,
  HiOutlineClock,
  HiCheck,
  HiChevronDown,
  HiArrowRight,
} from "react-icons/hi";
import { api } from "../api";
import { currency } from "../context/ShopContext";

// Answers only describe what the shop actually does today.
const FAQS = [
  {
    q: "How can I track my order?",
    a: (
      <>
        Sign in and open{" "}
        <Link to="/orders" className="font-medium text-primary underline">
          My Orders
        </Link>
        . Each order shows a live progress tracker from Order Placed to Delivered.
      </>
    ),
  },
  {
    q: "Which payment methods do you accept?",
    a: "You can pay online with Chapa (cards, telebirr, CBE and more), send a CBE bank transfer and upload your receipt, or pay cash on delivery.",
  },
  {
    q: "How much is delivery?",
    a: `Delivery is a flat ${currency} 150 per order, usually within 2–5 days in Addis Ababa.`,
  },
  {
    q: "How can I change or cancel my order?",
    a: "Send us a message using the form above with your order ID and what you'd like to change. The sooner you write, the easier it is for us to help.",
  },
];

const FaqItem = ({ item, open, onToggle }) => (
  <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-card">
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
    >
      <span className="font-display text-base font-semibold text-ink">{item.q}</span>
      <HiChevronDown
        size={18}
        className={`shrink-0 text-primary transition-transform duration-200 ${open ? "rotate-180" : ""}`}
      />
    </button>
    {open && <div className="px-5 pb-5 text-sm leading-relaxed text-stone">{item.a}</div>}
  </div>
);

const Contact = () => {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [status, setStatus] = useState("idle"); // idle | loading | success | error
  const [errorMsg, setErrorMsg] = useState("");
  const [openFaq, setOpenFaq] = useState(0);

  const details = [
    { icon: HiOutlineMail, label: "Email", value: "hello@marqato.et" },
    { icon: HiOutlinePhone, label: "Phone", value: "+251 9XX XXX XXX" },
    { icon: HiOutlineLocationMarker, label: "Location", value: "Merkato, Addis Ababa, Ethiopia" },
    { icon: HiOutlineClock, label: "Hours", value: "Mon – Sat, 9:00 – 18:00" },
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus("loading");
    setErrorMsg("");
    try {
      const data = await api("/api/user/contact", {
        method: "POST",
        body: JSON.stringify(form),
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
      {/* Hero + form */}
      <div className="grid gap-10 md:grid-cols-2 md:gap-14">
        <div>
          <span className="chip uppercase tracking-wide">Get in touch</span>
          <h1 className="mb-3 mt-4 font-display text-4xl font-medium text-ink md:text-5xl">Contact Us</h1>
          <p className="mb-8 text-stone">
            We'd love to hear from you! Questions about an order or a product? Send us a message.
          </p>

          <div className="space-y-4">
            {details.map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center gap-4 rounded-2xl border border-border bg-white p-4 shadow-card">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primaryLight">
                  <Icon className="text-primary" size={20} />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-stone">{label}</p>
                  <p className="text-sm font-medium text-ink">{value}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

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
            className="yuna-input"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          />
          <input
            required
            type="email"
            placeholder="Email"
            className="yuna-input"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
          />
          <textarea
            required
            placeholder="Message"
            rows={5}
            className="yuna-input"
            value={form.message}
            onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
          />
          <button type="submit" disabled={status === "loading"} className="btn-rose w-full !py-3.5 text-sm">
            {status === "loading" ? "Sending…" : "Send Message"}
            {status !== "loading" && <HiArrowRight />}
          </button>
        </form>
      </div>

      {/* FAQ */}
      <section className="mx-auto mt-16 max-w-3xl md:mt-24">
        <div className="mb-8 text-center">
          <h2 className="font-display text-3xl font-medium text-ink md:text-4xl">
            Frequently Asked Questions
          </h2>
          <p className="mt-2 text-sm text-stone">Find answers to common questions.</p>
        </div>
        <div className="space-y-3">
          {FAQS.map((item, i) => (
            <FaqItem
              key={item.q}
              item={item}
              open={openFaq === i}
              onToggle={() => setOpenFaq(openFaq === i ? -1 : i)}
            />
          ))}
        </div>
      </section>
    </div>
  );
};

export default Contact;