import { useState } from "react";
import { Shield, Lock, Info } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { authApi, profileApi } from "../../lib/api";
import { useToast } from "../../components/ui/Toast";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";

const inp = "w-full bg-primary border border-border rounded-lg px-4 py-2.5 text-light text-sm focus:outline-none focus:border-accent transition-colors";

function Toggle({ enabled, onToggle }) {
  return (
    <button
      onClick={onToggle}
      className={`relative w-11 h-6 rounded-full transition-colors duration-200 flex-shrink-0
        ${enabled ? "bg-accent" : "bg-border"}`}
    >
      <span
        className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200
          ${enabled ? "translate-x-6" : "translate-x-1"}`}
      />
    </button>
  );
}

export function Settings() {
  const { user, setUser } = useAuth();
  const addToast = useToast();

  // Name update
  const [displayName, setDisplayName] = useState(user?.name || "");
  const [savingName, setSavingName] = useState(false);

  // Password change
  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });
  const [savingPw, setSavingPw] = useState(false);

  const PREF_KEY = "robita_notif_prefs";
  const [prefs, setPrefs] = useState(() => {
    try {
      const stored = localStorage.getItem(PREF_KEY);
      return stored ? JSON.parse(stored) : { newNotices: true, monthlyReminders: true, groupActivity: false };
    } catch {
      return { newNotices: true, monthlyReminders: true, groupActivity: false };
    }
  });

  const isLocalAuth = !user?.auth_provider || user.auth_provider === "local";

  const handleNameSave = async (e) => {
    e.preventDefault();
    setSavingName(true);
    try {
      const { data } = await profileApi.updateMe({ name: displayName });
      if (setUser) setUser((prev) => ({ ...prev, name: data.name }));
      addToast("Display name updated.", "success");
    } catch {
      addToast("Failed to update name.", "error");
    } finally {
      setSavingName(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    if (passwords.next !== passwords.confirm) {
      addToast("New passwords don't match.", "error");
      return;
    }
    if (passwords.next.length < 8) {
      addToast("Password must be at least 8 characters.", "error");
      return;
    }
    setSavingPw(true);
    try {
      await authApi.changePassword(passwords.current, passwords.next);
      setPasswords({ current: "", next: "", confirm: "" });
      addToast("Password changed. Other sessions have been signed out.", "success");
    } catch (err) {
      addToast(err.response?.data?.detail || "Failed to change password.", "error");
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Account info */}
      <div className="bg-surface border border-border rounded-2xl p-7">
        <h2 className="font-heading font-bold text-light text-xl mb-1">Account Settings</h2>
        <div className="flex items-center gap-2 mb-6">
          <Badge variant={isLocalAuth ? "teal" : "blue"}>
            {isLocalAuth ? "Local account" : `Managed by ${user?.auth_provider?.toUpperCase()}`}
          </Badge>
          {!isLocalAuth && (
            <span className="text-muted text-xs">
              Your identity is provided by your institution.
            </span>
          )}
        </div>

        {/* Display name */}
        <form onSubmit={handleNameSave} className="space-y-4 pb-6 border-b border-border mb-6">
          <h3 className="font-heading font-semibold text-light text-base">Profile</h3>
          <div>
            <label className="block text-muted text-xs mb-1.5">Display Name</label>
            <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className={inp} />
          </div>
          <div>
            <label className="block text-muted text-xs mb-1.5">Email Address</label>
            <input value={user?.email || ""} readOnly className={`${inp} opacity-60 cursor-not-allowed`} />
            <p className="text-muted text-xs mt-1.5">Email cannot be changed here. Contact admin.</p>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-muted text-xs mb-1.5">Role</label>
              <input value={user?.role || ""} readOnly className={`${inp} opacity-60 cursor-not-allowed`} />
            </div>
            <div>
              <label className="block text-muted text-xs mb-1.5">Batch</label>
              <input value={user?.batch || "—"} readOnly className={`${inp} opacity-60 cursor-not-allowed`} />
            </div>
          </div>
          <Button variant="primary" size="sm" type="submit" disabled={savingName}>
            {savingName ? "Saving…" : "Save Changes"}
          </Button>
        </form>

        {/* Change password */}
        {isLocalAuth ? (
          <form onSubmit={handlePasswordSave} className="space-y-4">
            <h3 className="font-heading font-semibold text-light text-base flex items-center gap-2">
              <Lock size={15} className="text-accent" /> Change Password
            </h3>
            {[
              { key: "current", label: "Current Password" },
              { key: "next", label: "New Password (min 8 characters)" },
              { key: "confirm", label: "Confirm New Password" },
            ].map(({ key, label }) => (
              <div key={key}>
                <label className="block text-muted text-xs mb-1.5">{label}</label>
                <input
                  type="password"
                  value={passwords[key]}
                  onChange={(e) => setPasswords({ ...passwords, [key]: e.target.value })}
                  placeholder="••••••••"
                  className={inp}
                />
              </div>
            ))}
            <Button variant="primary" size="sm" type="submit" disabled={savingPw}>
              {savingPw ? "Updating…" : "Update Password"}
            </Button>
          </form>
        ) : (
          <div className="flex items-start gap-3 bg-primary border border-border rounded-xl p-4">
            <Info size={16} className="text-accent flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-light text-sm font-medium">
                Password managed by {user?.auth_provider?.toUpperCase()}
              </p>
              <p className="text-muted text-xs mt-1">
                Your account uses your institutional login. To change your password,
                visit your institution's account portal. If you also want a local
                Robita password, contact the admin.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Notification preferences */}
      <div className="bg-surface border border-border rounded-2xl p-7">
        <h2 className="font-heading font-bold text-light text-xl mb-2 flex items-center gap-2">
          <Shield size={18} className="text-accent" /> Notification Preferences
        </h2>
        <p className="text-muted text-xs mb-6">
          Preferences are saved in your browser only. Email notifications are not yet active — these toggles will take effect once the email service is configured on the server.
        </p>
        <div className="space-y-5">
          {[
            { key: "newNotices", label: "New Notices", desc: "Get notified when a new notice is posted." },
            { key: "monthlyReminders", label: "Monthly Update Reminders", desc: "Reminder when your monthly report is due." },
            { key: "groupActivity", label: "Group Activity", desc: "New uploads and changes in your research group." },
          ].map(({ key, label, desc }) => (
            <div key={key} className="flex items-center justify-between gap-4">
              <div>
                <p className="text-light text-sm font-medium">{label}</p>
                <p className="text-muted text-xs mt-0.5">{desc}</p>
              </div>
              <Toggle
                enabled={prefs[key]}
                onToggle={() => {
                  const updated = { ...prefs, [key]: !prefs[key] };
                  setPrefs(updated);
                  localStorage.setItem(PREF_KEY, JSON.stringify(updated));
                  addToast(`${label} ${updated[key] ? "enabled" : "disabled"}.`, "info");
                }}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default Settings;
