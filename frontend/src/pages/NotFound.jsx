import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { HiArrowRight, HiOutlineArrowLeft, HiOutlineTruck, HiOutlineMail } from "react-icons/hi";
import { YunaFlower } from "../components/YunaLogo";

// Shown for any storefront address that does not exist (App.jsx: path="*").
const NotFound = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "Page not found";
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="mx-auto max-w-3xl px-5 py-20 text-center md:py-28">
      <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-primaryLight">
        <YunaFlower size={52} />
      </div>

      <p className="mb-2 font-display text-6xl font-semibold text-primary md:text-7xl">404</p>
      <h1 className="mb-3 font-display text-2xl font-medium text-ink md:text-3xl">
        This page could not be found
      </h1>
      <p className="mx-auto mb-1 max-w-md text-stone">
        The link may be broken, or the page may have moved.
      </p>
      <p className="mx-auto mb-8 max-w-md break-all text-xs text-stone/70">{pathname}</p>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button type="button" onClick={() => navigate(-1)} className="btn-outline-rose">
          <HiOutlineArrowLeft /> Go back
        </button>
        <Link to="/" className="btn-outline-rose">
          Home
        </Link>
        <Link to="/shop" className="btn-rose">
          Continue shopping <HiArrowRight />
        </Link>
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm">
        <Link to="/track" className="inline-flex items-center gap-1.5 text-primary hover:underline">
          <HiOutlineTruck /> Track an order
        </Link>
        <Link to="/contact" className="inline-flex items-center gap-1.5 text-primary hover:underline">
          <HiOutlineMail /> Contact us
        </Link>
      </div>
    </div>
  );
};

export default NotFound;