import { Link } from "react-router-dom";
import { YunaFlower } from "../components/YunaLogo";

const About = () => (
  <div className="mx-auto max-w-4xl px-5 py-16 md:px-8">
    <span className="inline-block rounded-full bg-primaryLight px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-primary">Our story</span>
    <div className="mt-3 mb-8 flex items-center gap-4">
      <YunaFlower size={52} />
      <h1 className="font-display text-4xl font-semibold md:text-5xl">Live Beautifully with Yuna</h1>
    </div>
    <div className="space-y-5 text-base leading-relaxed text-stone">
      <p>
        Yuna is a place for fashion, beauty and home pieces you will actually love. Every product is picked with care,
        photographed honestly and priced fairly.
      </p>
      <p>
        We deliver with the same care you would take yourself. Pay online with Chapa, send a bank transfer, or pay when
        your order arrives, whichever feels easiest.
      </p>
    </div>
    <div className="mt-12 grid grid-cols-3 gap-6">
      {[
        ["2–5 days", "Delivery"],
        ["Secure", "Checkout"],
        ["7-day", "Exchange"],
      ].map(([num, label]) => (
        <div key={label} className="rounded-2xl border border-border bg-white p-6 text-center shadow-card">
          <p className="font-display text-3xl font-semibold text-primary">{num}</p>
          <p className="mt-1 text-sm text-stone">{label}</p>
        </div>
      ))}
    </div>
    <Link to="/shop" className="btn-rose mt-10 text-sm">Shop Now</Link>
  </div>
);

export default About;