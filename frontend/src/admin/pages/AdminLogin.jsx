import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { adminLogin } from "../../api";
import { YunaFlower } from "../../components/YunaLogo";
import { ADMIN_TOKEN_KEY } from "../../lib/tokens";

const AdminLogin = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || "/admin";
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await adminLogin(form.email, form.password);
      if (data.success) {
        localStorage.setItem(ADMIN_TOKEN_KEY, data.token);
        navigate(from, { replace: true });
      } else {
        setError(data.message || "Invalid credentials");
      }
    } catch {
      setError("Could not connect to server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="flex min-h-screen items-center justify-center px-4"
      style={{ background: "radial-gradient(900px 500px at 80% 0%, #fbd3e1 0%, transparent 60%), linear-gradient(135deg, #fff7fa 0%, #fde3ec 100%)" }}
    >
      <form onSubmit={handleSubmit} className="w-full max-w-sm rounded-3xl border border-border bg-white/90 p-8 shadow-dropdown backdrop-blur">
        <div className="mb-6 flex flex-col items-center">
          <YunaFlower size={52} />
          <h1 className="mt-3 font-display text-3xl font-semibold text-ink">Yuna</h1>
          <p className="mt-1 text-xs uppercase tracking-widest text-stone">Admin Panel</p>
        </div>

        {error && (
          <p className="mb-4 rounded-xl border border-danger/20 bg-danger/10 px-4 py-2 text-center text-sm text-danger">{error}</p>
        )}

        <div className="space-y-3">
          <input
            type="email"
            required
            autoComplete="username"
            placeholder="Admin email"
            className="yuna-input"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <input
            type="password"
            required
            autoComplete="current-password"
            placeholder="Password"
            className="yuna-input"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </div>

        <button type="submit" disabled={loading} className="btn-rose mt-5 w-full">
          {loading ? "Signing in…" : "Sign in"}
        </button>
        <p className="mt-4 text-center text-xs text-stone">Manage. Grow. Succeed.</p>
      </form>
    </div>
  );
};

export default AdminLogin;