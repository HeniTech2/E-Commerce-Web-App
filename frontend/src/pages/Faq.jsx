import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  HiChevronDown,
  HiArrowRight,
  HiOutlineSearch,
  HiOutlineTruck,
  HiOutlineMail,
} from "react-icons/hi";
import { currency } from "../context/ShopContext";
import { YunaFlower } from "../components/YunaLogo";

// Answers only describe what the shop actually does today.
const FAQS = [
  {
    q: "How can I track my order?",
    text: "track order my orders order number",
    a: (
      <>
        Open the{" "}
        <Link to="/track" className="font-medium text-primary underline">Track Order</Link>{" "}
        page and enter your order number, or sign in and visit{" "}
        <Link to="/orders" className="font-medium text-primary underline">My Orders</Link>.
      </>
    ),
  },
  {
    q: "What is your return policy?",
    a: "We offer a 7-day exchange. Contact us with your order number and we will help you with the next step.",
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
    q: "Do you ship internationally?",
    a: "Right now we deliver within Ethiopia. If you need another destination, send us a message and we will let you know what is possible.",
  },
  {
    q: "How can I change or cancel my order?",
    a: "Send us a message from the Contact page with your order number and what you would like to change. The sooner you write, the easier it is for us to help.",
  },
  {
    q: "Can I use a coupon code?",
    a: "Yes. Enter your code in the cart summary before checkout. The discount is shown right away.",
  },
];

const Faq = () => {
  const [open, setOpen] = useState(0);
  const [term, setTerm] = useState("");

  const visible = useMemo(() => {
    const t = term.trim().toLowerCase();
    if (!t) return FAQS;
    return FAQS.filter((f) => `${f.q} ${f.text || ""} ${typeof f.a === "string" ? f.a : ""}`.toLowerCase().includes(t));
  }, [term]);

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 md:px-8 md:py-14">
      <div className="grid gap-8 lg:grid-cols-[2fr_3fr] lg:gap-10">
        {/* Left: floral intro panel */}
        <div className="relative h-fit overflow-hidden rounded-3xl bg-blush-gradient p-6 md:p-10">
          <div className="pointer-events-none absolute -bottom-12 -right-12 opacity-30">
            <YunaFlower size={260} color="#F4B6CB" center="#FFF1F5" />
          </div>
          <div className="pointer-events-none absolute -left-6 -top-6 opacity-20">
            <YunaFlower size={120} color="#F4B6CB" center="#FFF1F5" />
          </div>

          <div className="relative">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
              <YunaFlower size={22} /> FAQ
            </span>
            <h1 className="mt-3 font-display text-4xl font-medium leading-tight text-ink md:text-5xl">
              Frequently Asked Questions
            </h1>
            <p className="mt-3 text-stone">Find answers to common questions.</p>

            <div className="relative mt-6">
              <HiOutlineSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stoneLight" size={18} />
              <input
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                placeholder="Search questions…"
                className="yuna-input !rounded-full !pl-10"
                aria-label="Search questions"
              />
            </div>

            <div className="mt-6 space-y-3">
              <Link
                to="/track"
                className="flex items-center gap-4 rounded-2xl bg-white/80 p-3 shadow-card transition-shadow hover:shadow-cardHover"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primaryLight text-primary">
                  <HiOutlineTruck size={20} />
                </span>
                <span className="flex-1">
                  <span className="block text-sm font-semibold text-ink">Track your order</span>
                  <span className="block text-xs text-stone">Enter your order number</span>
                </span>
                <HiArrowRight className="text-primary" />
              </Link>
              <Link
                to="/contact"
                className="flex items-center gap-4 rounded-2xl bg-white/80 p-3 shadow-card transition-shadow hover:shadow-cardHover"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primaryLight text-primary">
                  <HiOutlineMail size={20} />
                </span>
                <span className="flex-1">
                  <span className="block text-sm font-semibold text-ink">Contact us</span>
                  <span className="block text-xs text-stone">We reply within 24 hours</span>
                </span>
                <HiArrowRight className="text-primary" />
              </Link>
            </div>
          </div>
        </div>

        {/* Right: accordion */}
        <div>
          <div className="space-y-3">
            {visible.length === 0 && (
              <div className="rounded-2xl border border-dashed border-border bg-white/70 p-8 text-center text-sm text-stone">
                No questions match “{term}”. Try another word or contact us below.
              </div>
            )}

            {visible.map((item) => {
              const i = FAQS.indexOf(item);
              const isOpen = open === i;
              return (
                <div
                  key={item.q}
                  className={`overflow-hidden rounded-2xl border bg-white transition-shadow ${
                    isOpen ? "border-primary/40 shadow-soft" : "border-border shadow-card"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? -1 : i)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span className="font-display text-base font-semibold text-ink">{item.q}</span>
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
                        isOpen ? "bg-primary text-white" : "bg-primaryLight text-primary"
                      }`}
                    >
                      <HiChevronDown size={18} className={`transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
                    </span>
                  </button>
                  {isOpen && <div className="px-5 pb-5 text-sm leading-relaxed text-stone">{item.a}</div>}
                </div>
              );
            })}
          </div>

          <div className="mt-6 rounded-2xl border border-border bg-primaryLight p-6 text-center">
            <p className="font-display text-lg font-semibold text-ink">Still need help?</p>
            <p className="mt-1 text-sm text-stone">We would love to hear from you.</p>
            <Link to="/contact" className="btn-rose mt-4 !py-2.5 text-sm">
              Contact us <HiArrowRight />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Faq;