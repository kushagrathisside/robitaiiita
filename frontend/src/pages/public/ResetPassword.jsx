import { useState, useEffect } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { authApi } from "../../lib/api";

export function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get("token") || "";
  const [form, setForm] = useState({ next: "", confirm: "" });
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!token) queueMicrotask(() => setErr("Missing or invalid reset link. Please request a new one."));
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.next !== form.confirm) { setErr("Passwords don't match."); return; }
    if (form.next.length < 8) { setErr("Password must be at least 8 characters."); return; }
    setErr("");
    setLoading(true);
    try {
      await authApi.resetPassword(token, form.next);
      setDone(true);
    } catch (ex) {
      setErr(ex.response?.data?.detail || "Reset failed. The link may have expired.");
    } finally {
      setLoading(false);
    }
  };

  const inp = "w-full bg-surface border border-border rounded-lg px-4 py-2.5 text-light text-sm focus:outline-none focus:border-accent transition-colors";

  return (
    <div className="min-h-screen bg-primary flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-surface border border-border rounded-2xl p-8">
        {done ? (
          <div className="text-center space-y-4">
            <div className="w-12 h-12 bg-accent/10 rounded-full flex items-center justify-center mx-auto text-2xl">✓</div>
            <h2 className="font-heading font-bold text-light text-xl">Password updated</h2>
            <p className="text-muted text-sm">All other sessions have been signed out for security.</p>
            <button
              onClick={() => navigate("/")}
              className="w-full bg-accent text-primary font-semibold py-2.5 rounded-lg hover:bg-accent/90 transition-colors shadow-teal-glow mt-2"
            >
              Back to portal
            </button>
          </div>
        ) : (
          <>
            <h2 className="font-heading font-bold text-light text-xl mb-2">Set new password</h2>
            <p className="text-muted text-sm mb-6">Choose a strong password for your Robita account.</p>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-muted text-xs mb-1.5">New Password</label>
                <input type="password" value={form.next} onChange={(e) => setForm((f) => ({ ...f, next: e.target.value }))}
                  placeholder="Min 8 characters" className={inp} required disabled={!token} />
              </div>
              <div>
                <label className="block text-muted text-xs mb-1.5">Confirm New Password</label>
                <input type="password" value={form.confirm} onChange={(e) => setForm((f) => ({ ...f, confirm: e.target.value }))}
                  placeholder="••••••••" className={inp} required disabled={!token} />
              </div>
              {err && <p className="text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{err}</p>}
              <button type="submit" disabled={loading || !token}
                className="w-full bg-accent text-primary font-semibold py-2.5 rounded-lg hover:bg-accent/90 transition-colors shadow-teal-glow disabled:opacity-60">
                {loading ? "Saving…" : "Set New Password"}
              </button>
            </form>
            <div className="text-center mt-4">
              <Link to="/" className="text-muted text-xs hover:text-accent transition-colors">
                ← Back to home
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default ResetPassword;
