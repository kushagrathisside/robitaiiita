// Settings page — account settings and notification preferences.
import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../components/ui/Toast";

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
  const { user } = useAuth();
  const addToast = useToast();
  const [displayName, setDisplayName] = useState(user?.name || "");
  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });
  const [prefs, setPrefs] = useState({
    newNotices: true,
    monthlyReminders: true,
    groupActivity: false,
  });

  const handleProfileSave = (e) => {
    e.preventDefault();
    addToast("Display name updated successfully!", "success");
  };

  const handlePasswordSave = (e) => {
    e.preventDefault();
    if (passwords.next !== passwords.confirm) {
      addToast("New passwords don't match.", "error");
      return;
    }
    setPasswords({ current: "", next: "", confirm: "" });
    addToast("Password changed successfully!", "success");
  };

  const inputCls = "w-full bg-primary border border-border rounded-lg px-4 py-2.5 text-light text-sm focus:outline-none focus:border-accent transition-colors";

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Account Settings */}
      <div className="bg-surface border border-border rounded-2xl p-7">
        <h2 className="font-heading font-bold text-light text-xl mb-6">Account Settings</h2>

        {/* Display name */}
        <form onSubmit={handleProfileSave} className="space-y-4 pb-6 border-b border-border mb-6">
          <h3 className="font-heading font-semibold text-light text-base">Profile</h3>
          <div>
            <label className="block text-muted text-xs mb-1.5">Display Name</label>
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-muted text-xs mb-1.5">Email Address</label>
            <input
              value={user?.email || ""}
              readOnly
              className={`${inputCls} opacity-60 cursor-not-allowed`}
            />
            <p className="text-muted text-xs mt-1.5">Email cannot be changed. Contact admin.</p>
          </div>
          <button
            type="submit"
            className="bg-accent text-primary font-semibold px-5 py-2 rounded-lg text-sm hover:bg-accent/90 transition-colors shadow-teal-glow"
          >
            Save Changes
          </button>
        </form>

        {/* Change password */}
        <form onSubmit={handlePasswordSave} className="space-y-4">
          <h3 className="font-heading font-semibold text-light text-base">Change Password</h3>
          {[
            { key: "current", label: "Current Password" },
            { key: "next", label: "New Password" },
            { key: "confirm", label: "Confirm New Password" },
          ].map(({ key, label }) => (
            <div key={key}>
              <label className="block text-muted text-xs mb-1.5">{label}</label>
              <input
                type="password"
                value={passwords[key]}
                onChange={(e) => setPasswords({ ...passwords, [key]: e.target.value })}
                placeholder="••••••••"
                className={inputCls}
              />
            </div>
          ))}
          <button
            type="submit"
            className="bg-accent text-primary font-semibold px-5 py-2 rounded-lg text-sm hover:bg-accent/90 transition-colors shadow-teal-glow"
          >
            Update Password
          </button>
        </form>
      </div>

      {/* Preferences */}
      <div className="bg-surface border border-border rounded-2xl p-7">
        <h2 className="font-heading font-bold text-light text-xl mb-6">Notification Preferences</h2>
        <div className="space-y-5">
          {[
            { key: "newNotices", label: "New Notices", desc: "Get notified when a new notice is posted on the board." },
            { key: "monthlyReminders", label: "Monthly Update Reminders", desc: "Reminder when monthly progress report is due." },
            { key: "groupActivity", label: "Group Activity Updates", desc: "Notifications for new uploads and activity in your research group." },
          ].map(({ key, label, desc }) => (
            <div key={key} className="flex items-center justify-between gap-4">
              <div>
                <p className="text-light text-sm font-medium">{label}</p>
                <p className="text-muted text-xs mt-0.5">{desc}</p>
              </div>
              <Toggle
                enabled={prefs[key]}
                onToggle={() => {
                  setPrefs({ ...prefs, [key]: !prefs[key] });
                  addToast(`${label} notifications ${!prefs[key] ? "enabled" : "disabled"}.`, "info");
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
