import { useState } from "react";
import { Link } from "react-router-dom";
import { HiChevronDown, HiArrowRight } from "react-icons/hi";
import { currency } from "../context/ShopContext";
import { YunaFlower } from "../components/YunaLogo";

// Answers only describe what the shop actually does today.
const FAQS = [
  {
    q: "How can I track my order?",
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

  return (
    <div className="mx-auto max-w-3xl px-5 py-12 md:px-8 md:py-16">
      <div className="mb-8 flex items-center gap-4">
        <YunaFlower size={44} />
        <div>
          <h1 className="font-display text-3xl font-semibold text-ink md:text-4xl">Frequently Asked Questions</h1>
          <p className="mt-1 text-sm text-stone">Find answers to common questions.</p>
        </div>
      </div>

      <div className="space-y-3">
        {FAQS.map((item, i) => (
          <div key={item.q} className="overflow-hidden rounded-2xl border border-border bg-white shadow-card">
            <button
              type="button"
              onClick={() => setOpen(open === i ? -1 : i)}
              aria-expanded={open === i}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
            >
              <span className="font-display text-base font-semibold text-ink">{item.q}</span>
              <HiChevronDown size={18} className={`shrink-0 text-primary transition-transform duration-200 ${open === i ? "rotate-180" : ""}`} />
            </button>
            {open === i && <div className="px-5 pb-5 text-sm leading-relaxed text-stone">{item.a}</div>}
          </div>
        ))}
      </div>

      <div className="mt-8 rounded-2xl border border-border bg-primaryLight p-6 text-center">
        <p className="font-display text-lg font-semibold text-ink">Still need help?</p>
        <p className="mt-1 text-sm text-stone">We would love to hear from you.</p>
        <Link to="/contact" className="btn-rose mt-4 !py-2.5 text-sm">Contact us <HiArrowRight /></Link>
      </div>
    </div>
  );
};

export default Faq;