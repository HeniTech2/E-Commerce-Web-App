import { useState, useContext } from "react";
import { useNavigate, Link } from "react-router-dom";
import { toast } from "sonner";
import { HiEye, HiEyeOff, HiArrowRight } from "react-icons/hi";
import { ShopContext } from "../context/ShopContext";
import { loginUser, registerUser } from "../api";
import { ADMIN_TOKEN_KEY } from "../lib/tokens";
import { LIMITS, PASSWORD_HINT, cleanLine, emailError, nameError, normalizeEmail, passwordError } from "../lib/validate";
import YunaLogo, { YunaFlower } from "../components/YunaLogo";

const Login = () => {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const { login } = useContext(ShopContext);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    const name = cleanLine(form.name);
    const email = normalizeEmail(form.email);

    // Check the form before sending. Login only needs both fields; the stronger
    // password rules apply when CHOOSING a password, so older accounts can still sign in.
    const problem =
      mode === "signup"
        ? nameError(name) || emailError(email) || passwordError(form.password)
        : emailError(email) || (form.password ? null : "Please enter your password");
    if (problem) {
      toast.error(problem);
      return;
    }

    setLoading(true);
    try {
      const data =
        mode === "login"
          ? await loginUser(email, form.password)
          : await registerUser(name, email, form.password);

      if (data.success && data.isAdmin) {
        // Admin signed in from the public page: go to the dashboard.
        localStorage.setItem(ADMIN_TOKEN_KEY, data.token);
        toast.success("Welcome back, admin!");
        navigate("/admin");
        return;
      }

      if (data.success) {
        login(data.token);
        toast.success(mode === "login" ? "Welcome back!" : "Account created!");
        navigate("/");
      } else {
        toast.error(data.message || "Something went wrong");
      }
    } catch {
      toast.error("Could not connect to server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-5 py-10 md:px-8 md:py-16">
      <div className="grid overflow-hidden rounded-3xl border border-border bg-white shadow-card md:grid-cols-2">
        {/* Left: floral brand panel */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-blush-gradient p-10 md:flex">
          <div className="pointer-events-none absolute -bottom-14 -right-14 opacity-30">
            <YunaFlower size={280} color="#F4B6CB" center="#FFF1F5" />
          </div>
          <div className="pointer-events-none absolute -left-8 -top-8 opacity-20">
            <YunaFlower size={130} color="#F4B6CB" center="#FFF1F5" />
          </div>

          <div className="relative">
            <YunaLogo size={40} textClass="text-3xl" />
          </div>

          <div className="relative">
            <h2 className="font-display text-4xl font-medium leading-tight text-ink">
              {mode === "login" ? "Welcome back to Yuna" : "Join Yuna today"}
            </h2>
            <p className="mt-3 max-w-xs text-stone">
              Fashion, beauty and more — all in one place. Track orders, save favourites and check out faster.
            </p>
            <p className="mt-8 font-script text-3xl text-primary">Live Beautifully ♡</p>
          </div>
        </div>

        {/* Right: form */}
        <div className="p-6 sm:p-10">
          <div className="mb-6 flex justify-center md:hidden">
            <YunaLogo size={36} textClass="text-2xl" />
          </div>

          <h1 className="font-display text-3xl font-semibold text-ink">
            {mode === "login" ? "Welcome back" : "Create an account"}
          </h1>
          <p className="mb-7 mt-1 text-sm text-stone">
            {mode === "login" ? "Sign in to continue shopping." : "It only takes a minute."}
          </p>

          <form className="space-y-4" onSubmit={handleSubmit}>
            {mode === "signup" && (
              <div>
                <label htmlFor="login-name" className="mb-1.5 block text-xs font-semibold text-ink2">
                  Full name
                </label>
                <input
                  id="login-name"
                  required
                  autoComplete="name"
                  maxLength={LIMITS.name.max}
                  placeholder="Sarah Johnson"
                  className="yuna-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
            )}

            <div>
              <label htmlFor="login-email" className="mb-1.5 block text-xs font-semibold text-ink2">
                Email
              </label>
              <input
                id="login-email"
                required
                type="email"
                autoComplete="email"
                maxLength={LIMITS.email.max}
                placeholder="you@email.com"
                className="yuna-input"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            <div>
              <label htmlFor="login-password" className="mb-1.5 block text-xs font-semibold text-ink2">
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  required
                  type={showPw ? "text" : "password"}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  maxLength={128}
                  placeholder="••••••••"
                  className="yuna-input !pr-11"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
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
              {mode === "signup" && <p className="mt-1.5 text-xs text-stone">{PASSWORD_HINT}</p>}
              {mode === "login" && (
                <div className="mt-2 text-right">
                  <Link to="/forgot-password" className="text-xs font-medium text-primary hover:underline">
                    Forgot password?
                  </Link>
                </div>
              )}
            </div>

            <button type="submit" disabled={loading} className="btn-rose w-full !py-3.5 text-sm">
              {loading ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
              {!loading && <HiArrowRight />}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-stone">
            {mode === "login" ? "New to Yuna? " : "Already have an account? "}
            <button
              type="button"
              onClick={() => setMode(mode === "login" ? "signup" : "login")}
              className="font-medium text-primary hover:underline"
            >
              {mode === "login" ? "Create one" : "Sign in"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;