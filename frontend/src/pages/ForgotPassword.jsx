import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { HiArrowRight, HiMail } from "react-icons/hi";
import { forgotPassword } from "../api";
import YunaLogo from "../components/YunaLogo";

// NEW: ask for a password reset link by email.
const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await forgotPassword(email.trim());
      if (data.success) setSentTo(email.trim());
      else toast.error(data.message || "Something went wrong");
    } catch {
      toast.error("Could not connect to server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-5 py-10 md:py-16">
      <div className="rounded-3xl border border-border bg-white p-6 shadow-card sm:p-10">
        <div className="mb-6 flex justify-center">
          <YunaLogo size={36} textClass="text-2xl" />
        </div>

        {sentTo ? (
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-blush text-primary">
              <HiMail size={26} />
            </div>
            <h1 className="font-display text-2xl font-semibold text-ink">Check your email</h1>
            <p className="mt-2 text-sm leading-relaxed text-stone">
              If an account exists for <span className="font-medium text-ink">{sentTo}</span>, we sent a link to
              reset your password. It works for 30 minutes.
            </p>
            <p className="mt-3 text-xs text-stoneLight">Nothing there? Check your spam folder.</p>
            <button
              type="button"
              onClick={() => setSentTo("")}
              className="mt-6 text-sm font-medium text-primary hover:underline"
            >
              Use a different email
            </button>
          </div>
        ) : (
          <>
            <h1 className="font-display text-3xl font-semibold text-ink">Forgot password?</h1>
            <p className="mb-7 mt-1 text-sm text-stone">
              Enter your email and we will send you a link to choose a new one.
            </p>

            <form className="space-y-4" onSubmit={handleSubmit}>
              <div>
                <label htmlFor="forgot-email" className="mb-1.5 block text-xs font-semibold text-ink2">
                  Email
                </label>
                <input
                  id="forgot-email"
                  required
                  type="email"
                  autoComplete="email"
                  placeholder="you@email.com"
                  className="yuna-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <button type="submit" disabled={loading} className="btn-rose w-full !py-3.5 text-sm">
                {loading ? "Please wait…" : "Send reset link"}
                {!loading && <HiArrowRight />}
              </button>
            </form>
          </>
        )}

        <p className="mt-6 text-center text-sm text-stone">
          Remembered it?{" "}
          <Link to="/login" className="font-medium text-primary hover:underline">
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
};

export default ForgotPassword;