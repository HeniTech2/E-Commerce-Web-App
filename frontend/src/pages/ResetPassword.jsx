import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { HiEye, HiEyeOff, HiArrowRight } from "react-icons/hi";
import { resetPassword } from "../api";
import { PASSWORD_HINT, passwordError } from "../lib/validate";
import YunaLogo from "../components/YunaLogo";

// NEW: choose a new password using the token from the emailed link.
const ResetPassword = () => {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [expired, setExpired] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const problem = passwordError(password);
    if (problem) return toast.error(problem);
    if (password !== confirm) return toast.error("The two passwords do not match");

    setLoading(true);
    try {
      const data = await resetPassword(token, password);
      if (data.success) {
        toast.success("Password updated. Please sign in.");
        navigate("/login", { replace: true });
      } else {
        toast.error(data.message || "Something went wrong");
        if (/invalid|expired/i.test(data.message || "")) setExpired(true);
      }
    } catch {
      toast.error("Could not connect to server");
    } finally {
      setLoading(false);
    }
  };

  const linkBad = !token || expired;

  return (
    <div className="mx-auto max-w-md px-5 py-10 md:py-16">
      <div className="rounded-3xl border border-border bg-white p-6 shadow-card sm:p-10">
        <div className="mb-6 flex justify-center">
          <YunaLogo size={36} textClass="text-2xl" />
        </div>

        {linkBad ? (
          <div className="text-center">
            <h1 className="font-display text-2xl font-semibold text-ink">This link will not work</h1>
            <p className="mt-2 text-sm leading-relaxed text-stone">
              The reset link is missing, has expired, or was already used. Please ask for a new one.
            </p>
            <Link to="/forgot-password" className="btn-rose mt-6 inline-flex !px-8 !py-3 text-sm">
              Request a new link
            </Link>
          </div>
        ) : (
          <>
            <h1 className="font-display text-3xl font-semibold text-ink">Choose a new password</h1>
            <p className="mb-7 mt-1 text-sm text-stone">{PASSWORD_HINT}</p>

            <form className="space-y-4" onSubmit={handleSubmit}>
              <div>
                <label htmlFor="reset-password" className="mb-1.5 block text-xs font-semibold text-ink2">
                  New password
                </label>
                <div className="relative">
                  <input
                    id="reset-password"
                    required
                    maxLength={128}
                    type={showPw ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="••••••••"
                    className="yuna-input !pr-11"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stoneLight transition-colors hover:text-primary"
                  >
                    {showPw ? <HiEyeOff size={18} /> : <HiEye size={18} />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="reset-confirm" className="mb-1.5 block text-xs font-semibold text-ink2">
                  Confirm new password
                </label>
                <input
                  id="reset-confirm"
                  required
                  type={showPw ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="••••••••"
                  className="yuna-input"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
              </div>

              <button type="submit" disabled={loading} className="btn-rose w-full !py-3.5 text-sm">
                {loading ? "Please wait…" : "Update password"}
                {!loading && <HiArrowRight />}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

export default ResetPassword;