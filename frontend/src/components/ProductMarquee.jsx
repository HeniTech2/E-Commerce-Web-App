import { Link } from "react-router-dom";
import { HiArrowRight } from "react-icons/hi";
import { currency } from "../context/ShopContext";
import { cldImage } from "../lib/cloudinary";

const firstImage = (p) => (Array.isArray(p.image) ? p.image[0] : p.image);

// Scrolling strip of real product photos. Pauses on hover, loops without a jump,
// and becomes a normal swipeable row for visitors who prefer reduced motion.
const ProductMarquee = ({ products = [], title = "Just In", subtitle = "Fresh picks from the shop", speed = 45 }) => {
  const items = products.filter((p) => firstImage(p)).slice(0, 12);
  if (items.length < 4) return null;

  const Row = ({ hidden = false }) => (
    <ul className="yuna-pm-row flex shrink-0 gap-4 pr-4" aria-hidden={hidden || undefined}>
      {items.map((p) => (
        <li key={p.id || p._id} className="w-40 shrink-0 sm:w-48 md:w-56">
          <Link
            to={`/product/${p.id || p._id}`}
            tabIndex={hidden ? -1 : undefined}
            className="group/card block"
          >
            <div className="overflow-hidden rounded-2xl bg-blush-gradient shadow-card transition-shadow duration-300 group-hover/card:shadow-cardHover">
              <img
                src={cldImage(firstImage(p), { w: 420, h: 540, crop: "fill" })}
                alt={hidden ? "" : p.name}
                loading="lazy"
                draggable="false"
                className="aspect-[4/5] w-full object-cover transition-transform duration-500 group-hover/card:scale-105"
              />
            </div>
            <p className="mt-2.5 line-clamp-1 text-sm font-medium text-ink">{p.name}</p>
            <p className="text-sm font-bold text-primary">
              {currency} {Number(p.price).toLocaleString()}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <section className="py-12" aria-label={title}>
      <style>{`
        @keyframes yuna-pm { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        .yuna-pm-track { width: max-content; animation: yuna-pm ${speed}s linear infinite; }
        .yuna-pm:hover .yuna-pm-track { animation-play-state: paused; }
        @media (prefers-reduced-motion: reduce) {
          .yuna-pm { overflow-x: auto; }
          .yuna-pm-track { animation: none; }
        }
      `}</style>

      <div className="mx-auto mb-6 flex max-w-7xl items-end justify-between px-5 md:px-8">
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink md:text-[28px]">{title}</h2>
          <p className="mt-1 text-sm text-stone">{subtitle}</p>
        </div>
        <Link to="/shop" className="flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
          View All <HiArrowRight size={14} />
        </Link>
      </div>

      <div className="yuna-pm overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
        <div className="yuna-pm-track flex">
          <Row />
          <Row hidden />
          <Row hidden />
        </div>
      </div>
    </section>
  );
};

export default ProductMarquee;