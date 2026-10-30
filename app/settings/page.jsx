"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";

import { useSettings } from "@/component/SettingsProvider";
import GreyHatZLogo from "@/component/brand/GreyHatZLogo";
import Background from "@/component/Background";

import Sidebar from "@/component/layout/Sidebar";
import Topbar from "@/component/layout/Topbar";

function SettingsCard({
  eyebrow,
  title,
  description,
  children,
  danger = false,
  icon,
}) {
  return (
    <section
      className={[
        "group relative overflow-hidden rounded-2xl border",
        "shadow-[0_20px_70px_rgba(0,0,0,0.28)]",
        "backdrop-blur-xl",
        danger
          ? [
              "border-red-400/15",
              "bg-red-400/[0.025]",
              "shadow-[0_12px_50px_rgba(248,113,113,0.045)]",
            ].join(" ")
          : ["border-white/[0.08]", "bg-white/[0.025]"].join(" "),
      ].join(" ")}
    >
      <div
        aria-hidden="true"
        className={[
          "pointer-events-none absolute -right-24 -top-24",
          "h-48 w-48 rounded-full blur-3xl",
          danger ? "bg-red-500/[0.05]" : "bg-violet-500/[0.06]",
        ].join(" ")}
      />

      <div
        className={[
          "relative border-b px-4 py-4",
          "sm:px-6 sm:py-5",
          danger ? "border-red-400/10" : "border-white/[0.07]",
        ].join(" ")}
      >
        <div className="flex items-start gap-3">
          {icon && (
            <div
              className={[
                "flex h-9 w-9 shrink-0 items-center justify-center",
                "rounded-xl border",
                danger
                  ? [
                      "border-red-400/15",
                      "bg-red-400/[0.06]",
                      "text-red-300",
                    ].join(" ")
                  : [
                      "border-violet-400/15",
                      "bg-violet-400/[0.07]",
                      "text-violet-300",
                    ].join(" "),
              ].join(" ")}
              aria-hidden="true"
            >
              {icon}
            </div>
          )}

          <div className="min-w-0">
            {eyebrow && (
              <p
                className={[
                  "text-[9px] font-bold uppercase",
                  "tracking-[0.24em]",
                  danger ? "text-red-300/60" : "text-cyan-300/55",
                ].join(" ")}
              >
                {eyebrow}
              </p>
            )}

            <h2 className="mt-1 text-base font-semibold tracking-tight text-white sm:text-[17px]">
              {title}
            </h2>

            {description && (
              <p className="mt-1 max-w-2xl text-xs leading-5 text-white/35 sm:text-[13px]">
                {description}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="relative p-4 sm:p-6">{children}</div>
    </section>
  );
}

function SettingRow({ title, description, children, last = false }) {
  return (
    <div
      className={[
        "flex min-w-0 flex-col gap-3 py-4",
        "sm:flex-row sm:items-center sm:justify-between sm:gap-6",
        !last ? "border-b border-white/[0.06]" : "",
      ].join(" ")}
    >
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-white/85">{title}</p>

        {description && (
          <p className="mt-1 w-full max-w-xl break-words text-xs leading-5 text-white/35">
            {description}
          </p>
        )}
      </div>

      <div className="w-full min-w-0 sm:w-44 sm:shrink-0">{children}</div>
    </div>
  );
}

function Input({ className = "", ...props }) {
  return (
    <input
      {...props}
      className={[
        "w-full min-w-0 rounded-xl border",
        "border-white/[0.09]",
        "bg-white/[0.025]",
        "px-3.5 py-2.5 text-sm text-white",
        "outline-none transition-all duration-200",
        "placeholder:text-white/20",
        "hover:border-white/[0.14]",
        "focus:border-cyan-400/40",
        "focus:bg-cyan-400/[0.025]",
        "focus:shadow-[0_0_25px_rgba(0,220,255,0.04)]",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      ].join(" ")}
    />
  );
}

function Select({ value, onChange, options, disabled = false }) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      disabled={disabled}
      className={[
        "w-full min-w-0 rounded-xl border",
        "border-white/[0.09]",
        "bg-[#09090b]",
        "px-3.5 py-2.5 text-sm text-white",
        "outline-none transition-all duration-200",
        "hover:border-white/[0.14]",
        "focus:border-cyan-400/40",
        "focus:bg-cyan-400/[0.025]",
        "disabled:cursor-not-allowed disabled:opacity-50",
      ].join(" ")}
    >
      {options.map((option) => (
        <option
          key={option.value}
          value={option.value}
          className="bg-[#09090b] text-white"
        >
          {option.label}
        </option>
      ))}
    </select>
  );
}

function Toggle({ checked, onChange, disabled = false, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label || (checked ? "Enabled" : "Disabled")}
      onClick={() => onChange(!checked)}
      disabled={disabled}
      className={[
        "relative h-6 w-11 shrink-0 rounded-full border",
        "transition-all duration-200",
        "focus-visible:outline-none",
        "focus-visible:ring-2",
        "focus-visible:ring-cyan-400/40",
        "focus-visible:ring-offset-2",
        "focus-visible:ring-offset-[#080A0D]",
        checked
          ? [
              "border-cyan-400/30",
              "bg-cyan-400/20",
              "shadow-[0_0_18px_rgba(0,220,255,0.07)]",
            ].join(" ")
          : "border-white/10 bg-white/[0.06]",
        disabled
          ? "cursor-not-allowed opacity-50"
          : "cursor-pointer hover:border-white/20",
      ].join(" ")}
    >
      <span
        className={[
          "absolute top-1/2 h-4 w-4",
          "-translate-y-1/2 rounded-full",
          "transition-all duration-200",
          checked
            ? [
                "left-[22px]",
                "bg-cyan-300",
                "shadow-[0_0_12px_rgba(103,232,249,0.55)]",
              ].join(" ")
            : "left-[2px] bg-white/30",
        ].join(" ")}
      />
    </button>
  );
}

function ActionButton({
  children,
  danger = false,
  disabled = false,
  onClick,
  className = "",
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={[
        "w-full rounded-xl border px-4 py-2.5",
        "text-sm font-medium",
        "transition-all duration-200",
        "active:scale-[0.98]",
        "focus-visible:outline-none",
        "focus-visible:ring-2",
        "focus-visible:ring-cyan-400/30",
        danger
          ? [
              "border-red-400/20",
              "bg-red-400/[0.06]",
              "text-red-200",
              "hover:border-red-400/30",
              "hover:bg-red-400/[0.12]",
              "focus-visible:ring-red-400/30",
            ].join(" ")
          : [
              "border-cyan-400/20",
              "bg-cyan-400/[0.08]",
              "text-cyan-200",
              "hover:border-cyan-400/30",
              "hover:bg-cyan-400/[0.13]",
              "hover:shadow-[0_0_24px_rgba(34,211,238,0.08)]",
            ].join(" "),
        "disabled:cursor-not-allowed disabled:opacity-40",
        className,
      ].join(" ")}
    >
      {children}
    </button>
  );
}

function IconUser() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c.8-3.4 3.1-5 7-5s6.2 1.6 7 5" />
    </svg>
  );
}

function IconMonitor() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="13" rx="2" />
      <path d="M8 21h8M12 17v4" />
    </svg>
  );
}

function IconBrain() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M9 4.5A3 3 0 0 0 6 7.5v.3A3.5 3.5 0 0 0 4 11a3.5 3.5 0 0 0 2 3.2v.3A3 3 0 0 0 9 17.5" />
      <path d="M15 4.5a3 3 0 0 1 3 3v.3a3.5 3.5 0 0 1 2 3.2 3.5 3.5 0 0 1-2 3.2v.3a3 3 0 0 1-3 3" />
      <path d="M9 4.5c1 0 2 1 2 2v11c0 1-1 2-2 2" />
      <path d="M15 4.5c-1 0-2 1-2 2v11c0 1-1 2 2 2" />
      <path d="M7 10h4M13 10h4" />
    </svg>
  );
}

function IconLock() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <rect x="4" y="10" width="16" height="10" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

function IconShield() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M12 3 20 6v5c0 5-3.2 8.5-8 10-4.8-1.5-8-5-8-10V6l8-3Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function SettingsNav({ active, onChange }) {
  const items = [
    ["account", "Account", <IconUser key="user" />],
    ["appearance", "Appearance", <IconMonitor key="monitor" />],
    ["ai", "AI behavior", <IconBrain key="brain" />],
    ["password", "Password", <IconLock key="lock" />],
    ["security", "Security", <IconShield key="shield" />],
  ];

  return (
    <nav
      className="min-w-0 lg:sticky lg:top-24 lg:self-start"
      aria-label="Settings sections"
    >
      <div
        className={[
          "rounded-2xl border border-white/[0.08]",
          "bg-[#080A0D]/80 p-1.5",
          "shadow-[0_12px_40px_rgba(0,0,0,0.28)]",
          "backdrop-blur-xl",
        ].join(" ")}
      >
        <div className="mb-1 hidden px-3 py-2 lg:block">
          <p className="text-[9px] font-bold uppercase tracking-[0.24em] text-white/25">
            Control center
          </p>
        </div>

        <div className="flex gap-1 overflow-x-auto scrollbar-none lg:block">
          {items.map(([id, label, icon]) => {
            const selected = active === id;

            return (
              <button
                key={id}
                type="button"
                onClick={() => onChange(id)}
                aria-current={selected ? "page" : undefined}
                className={[
                  "group relative flex shrink-0",
                  "items-center whitespace-nowrap rounded-xl",
                  "px-3 py-2.5 text-left text-xs font-medium",
                  "transition-all duration-200",
                  "focus-visible:outline-none",
                  "focus-visible:ring-2",
                  "focus-visible:ring-cyan-400/30",
                  "lg:w-full",
                  selected
                    ? [
                        "bg-cyan-400/[0.10]",
                        "text-cyan-200",
                        "shadow-[inset_0_0_20px_rgba(34,211,238,0.04)]",
                      ].join(" ")
                    : [
                        "text-white/40",
                        "hover:bg-white/[0.04]",
                        "hover:text-white/80",
                      ].join(" "),
                ].join(" ")}
              >
                <span
                  className={[
                    "mr-2.5 flex h-5 w-5 shrink-0",
                    "items-center justify-center",
                    "rounded-md",
                    selected
                      ? "text-cyan-300"
                      : "text-white/25 group-hover:text-white/60",
                  ].join(" ")}
                >
                  {icon}
                </span>

                {label}

                {selected && (
                  <span
                    aria-hidden="true"
                    className={[
                      "ml-auto hidden h-1.5 w-1.5",
                      "rounded-full bg-cyan-300",
                      "shadow-[0_0_10px_rgba(103,232,249,0.8)]",
                      "lg:block",
                    ].join(" ")}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

async function readJson(response) {
  const text = await response.text();

  if (!text) {
    return {};
  }

  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

function AccountSettings({ showToast }) {
  const router = useRouter();
  const { update: updateSession } = useSession();

  const [account, setAccount] = useState(null);

  const [name, setName] = useState("");

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadAccount() {
      try {
        const response = await fetch("/api/settings/account", {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
        });

        const data = await readJson(response);

        if (response.status === 401) {
          router.push("/login");
          return;
        }

        if (!response.ok) {
          throw new Error(data.error || "Failed to load account settings");
        }

        if (!data.user || typeof data.user !== "object") {
          throw new Error("Invalid account response");
        }

        if (controller.signal.aborted) {
          return;
        }

        setAccount(data.user);
        setName(typeof data.user.name === "string" ? data.user.name : "");
      } catch (error) {
        if (error?.name === "AbortError") {
          return;
        }

        if (controller.signal.aborted) {
          return;
        }

        console.error("Account settings load error:", error);

        showToast(error?.message || "Failed to load account settings");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadAccount();

    return () => {
      controller.abort();
    };
  }, [router, showToast]);

  async function saveAccount() {
    if (saving) return;

    const trimmedName = name.trim();

    if (!trimmedName) {
      showToast("Name cannot be empty");
      return;
    }

    if (trimmedName.length > 100) {
      showToast("Name must be 100 characters or less");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/settings/account", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: trimmedName,
        }),
      });

      const data = await readJson(response);

      if (response.status === 401) {
        router.push("/login");
        return;
      }

      if (!response.ok) {
        throw new Error(data.error || "Failed to update account");
      }

      if (!data.user || typeof data.user !== "object") {
        throw new Error("Invalid account response");
      }

      setAccount(data.user);

      setName(
        typeof data.user.name === "string" ? data.user.name : trimmedName,
      );

      await updateSession({});

      showToast("Account updated successfully");
    } catch (error) {
      console.error("Account settings save error:", error);

      showToast(error?.message || "Failed to update account");
    } finally {
      setSaving(false);
    }
  }

  return (
    <SettingsCard
      eyebrow="Identity"
      title="Account"
      description="Manage the identity information associated with your GreyHatZ workspace."
      icon={<IconUser />}
    >
      <div className="grid gap-5">
        <div>
          <label
            htmlFor="settings-display-name"
            className="text-xs font-medium text-white/55"
          >
            Display name
          </label>

          <p className="mb-2 mt-1 text-xs text-white/25">
            Shown throughout your GreyHatZ workspace.
          </p>

          <Input
            id="settings-display-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            disabled={loading || saving}
            maxLength={100}
            placeholder="Your name"
            autoComplete="name"
          />
        </div>

        <div>
          <label
            htmlFor="settings-email"
            className="text-xs font-medium text-white/55"
          >
            Email address
          </label>

          <p className="mb-2 mt-1 text-xs text-white/25">
            Your account identity cannot be changed here.
          </p>

          <Input
            id="settings-email"
            value={account?.email || ""}
            disabled
            readOnly
          />
        </div>

        <div className="flex justify-end pt-1">
          <ActionButton onClick={saveAccount} disabled={loading || saving}>
            {saving ? "Saving..." : "Save changes"}
          </ActionButton>
        </div>
      </div>
    </SettingsCard>
  );
}

function AppearanceSettings({ showToast }) {
  const {
    settings,
    loading,
    saving,
    setCompactMode,
    setAnimations,
    resetSettings,
  } = useSettings();

  async function handleReset() {
    if (loading || saving) return;

    try {
      await resetSettings();

      showToast("Appearance reset successfully");
    } catch (error) {
      console.error("Appearance reset error:", error);

      showToast(error?.message || "Failed to reset appearance");
    }
  }

  return (
    <SettingsCard
      eyebrow="Interface"
      title="Appearance"
      description="Control the visual behavior of the GreyHatZ interface."
      icon={<IconMonitor />}
    >
      <div className="divide-y divide-white/[0.06]">
        <SettingRow
          title="Compact mode"
          description="Reduce spacing to display more security information at once."
        >
          <Toggle
            checked={settings.compactMode}
            onChange={setCompactMode}
            disabled={loading || saving}
            label="Compact mode"
          />
        </SettingRow>

        <SettingRow
          title="Animations"
          description="Enable interface transitions and visual motion."
          last
        >
          <Toggle
            checked={settings.animations}
            onChange={setAnimations}
            disabled={loading || saving}
            label="Animations"
          />
        </SettingRow>
      </div>

      <div className="mt-5 flex justify-end">
        <button
          type="button"
          onClick={handleReset}
          disabled={loading || saving}
          className={[
            "rounded-lg px-2 py-1 text-xs",
            "text-white/35 transition-all duration-200",
            "hover:bg-white/[0.04]",
            "hover:text-white/70",
            "focus-visible:outline-none",
            "focus-visible:ring-2",
            "focus-visible:ring-cyan-400/30",
            "disabled:cursor-not-allowed",
            "disabled:opacity-40",
          ].join(" ")}
        >
          Reset appearance
        </button>
      </div>
    </SettingsCard>
  );
}

function AISettings() {
  const {
    settings,
    loading,
    saving,
    setResponseStyle,
    setSecurityMode,
    setCodeExamples,
  } = useSettings();

  return (
    <SettingsCard
      eyebrow="Intelligence"
      title="AI behavior"
      description="Configure how Grey Hat Scout responds to security and development requests."
      icon={<IconBrain />}
    >
      <div
        className={[
          "mb-5 flex flex-col gap-4 rounded-xl border",
          "border-violet-400/15",
          "bg-gradient-to-r",
          "from-violet-400/[0.07]",
          "to-cyan-400/[0.04]",
          "p-4 sm:flex-row sm:items-center",
          "sm:justify-between",
        ].join(" ")}
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="shrink-0">
            <GreyHatZLogo size="sm" />
          </div>

          <div className="min-w-0">
            <p className="text-sm font-semibold text-white">Grey Hat Scout</p>

            <p className="text-[11px] text-white/35">
              AI security intelligence layer
            </p>
          </div>
        </div>

        <div className="flex w-fit shrink-0 items-center gap-2 rounded-full border border-cyan-400/15 bg-cyan-400/[0.04] px-3 py-1.5">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_9px_rgba(103,232,249,0.7)]"
          />

          <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-cyan-200/70">
            Online
          </span>
        </div>
      </div>

      <div className="divide-y divide-white/[0.06]">
        <SettingRow
          title="Response style"
          description="Control the level of detail in Grey Hat Scout's responses."
        >
          <Select
            value={settings.responseStyle}
            onChange={setResponseStyle}
            disabled={loading || saving}
            options={[
              {
                value: "concise",
                label: "Concise",
              },
              {
                value: "balanced",
                label: "Balanced",
              },
              {
                value: "detailed",
                label: "Detailed",
              },
            ]}
          />
        </SettingRow>

        <SettingRow
          title="Security mode"
          description="Keep Scout focused on security analysis, defensive practices, and authorized testing."
        >
          <Toggle
            checked={settings.securityMode}
            onChange={setSecurityMode}
            disabled={loading || saving}
            label="Security mode"
          />
        </SettingRow>

        <SettingRow
          title="Code examples"
          description="Allow Scout to include code examples when they are useful."
          last
        >
          <Toggle
            checked={settings.codeExamples}
            onChange={setCodeExamples}
            disabled={loading || saving}
            label="Code examples"
          />
        </SettingRow>
      </div>
    </SettingsCard>
  );
}

function PasswordSettings({ showToast }) {
  const router = useRouter();

  const [currentPassword, setCurrentPassword] = useState("");

  const [newPassword, setNewPassword] = useState("");

  const [confirmPassword, setConfirmPassword] = useState("");

  const [saving, setSaving] = useState(false);

  async function changePassword() {
    if (saving) return;

    if (!currentPassword || !newPassword || !confirmPassword) {
      showToast("Complete all password fields");
      return;
    }

    if (newPassword.length < 8) {
      showToast("New password must be at least 8 characters");
      return;
    }

    if (newPassword.length > 128) {
      showToast("New password must be 128 characters or less");
      return;
    }

    if (newPassword !== confirmPassword) {
      showToast("New passwords do not match");
      return;
    }

    if (currentPassword === newPassword) {
      showToast("New password must be different");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/settings/password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      const data = await readJson(response);

      if (response.status === 401) {
        router.push("/login");
        return;
      }

      if (!response.ok) {
        throw new Error(data.error || "Failed to change password");
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      showToast("Password changed successfully");
    } catch (error) {
      console.error("Password change error:", error);

      showToast(error?.message || "Failed to change password");
    } finally {
      setSaving(false);
    }
  }

  return (
    <SettingsCard
      eyebrow="Credentials"
      title="Password"
      description="Update the password used to access your GreyHatZ account."
      icon={<IconLock />}
    >
      <div className="grid gap-5">
        <div>
          <label
            htmlFor="current-password"
            className="text-xs font-medium text-white/55"
          >
            Current password
          </label>

          <Input
            id="current-password"
            className="mt-2"
            type="password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            disabled={saving}
            autoComplete="current-password"
            placeholder="Current password"
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="new-password"
              className="text-xs font-medium text-white/55"
            >
              New password
            </label>

            <Input
              id="new-password"
              className="mt-2"
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              disabled={saving}
              autoComplete="new-password"
              placeholder="New password"
            />
          </div>

          <div>
            <label
              htmlFor="confirm-password"
              className="text-xs font-medium text-white/55"
            >
              Confirm password
            </label>

            <Input
              id="confirm-password"
              className="mt-2"
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              disabled={saving}
              autoComplete="new-password"
              placeholder="Confirm password"
            />
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.06] bg-white/[0.018] p-3.5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">
            Password requirements
          </p>

          <div className="mt-3 grid gap-2 text-[11px] text-white/35 sm:grid-cols-2">
            <span className={newPassword.length >= 8 ? "text-cyan-300/80" : ""}>
              • At least 8 characters
            </span>

            <span
              className={
                Boolean(newPassword) && newPassword === confirmPassword
                  ? "text-cyan-300/80"
                  : ""
              }
            >
              • Passwords match
            </span>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <ActionButton onClick={changePassword} disabled={saving}>
            {saving ? "Updating..." : "Update password"}
          </ActionButton>
        </div>
      </div>
    </SettingsCard>
  );
}

function SecuritySettings({ showToast }) {
  const router = useRouter();

  const [signingOut, setSigningOut] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);

  const [deleteConfirmation, setDeleteConfirmation] = useState("");

  const [deletePassword, setDeletePassword] = useState("");

  const [deleting, setDeleting] = useState(false);

  async function handleSignOut() {
    if (signingOut || deleting) {
      return;
    }

    setSigningOut(true);

    try {
      await signOut({
        callbackUrl: "/login",
      });
    } catch (error) {
      console.error("Sign out error:", error);

      setSigningOut(false);

      showToast("Failed to sign out");
    }
  }

  async function handleDeleteAccount() {
    if (deleting || signingOut || deleteConfirmation !== "DELETE") {
      return;
    }

    if (!deletePassword) {
      showToast("Enter your current password");
      return;
    }

    setDeleting(true);

    try {
      const response = await fetch("/api/settings/account/delete", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          currentPassword: deletePassword,
          confirmation: "DELETE",
        }),
      });

      const data = await readJson(response);

      if (response.status === 401) {
        router.push("/login");
        return;
      }

      if (!response.ok) {
        throw new Error(data.error || "Failed to delete account");
      }

      await signOut({
        callbackUrl: "/login?deleted=true",
      });
    } catch (error) {
      console.error("Delete account error:", error);

      setDeleting(false);

      showToast(error?.message || "Failed to delete account");
    }
  }

  function cancelDelete() {
    if (deleting) return;

    setDeleteOpen(false);
    setDeleteConfirmation("");
    setDeletePassword("");
  }

  return (
    <SettingsCard
      eyebrow="Security"
      title="Security & sessions"
      description="Manage your current session and permanently destructive account actions."
      danger
      icon={<IconShield />}
    >
      <div className="divide-y divide-white/[0.06]">
        <SettingRow
          title="Current session"
          description="Sign out of the GreyHatZ session currently active on this device."
        >
          <ActionButton
            onClick={handleSignOut}
            disabled={signingOut || deleting}
          >
            {signingOut ? "Signing out..." : "Sign out"}
          </ActionButton>
        </SettingRow>

        <SettingRow
          title="Session status"
          description="Your current authentication session is active."
        >
          <div className="flex w-fit items-center gap-2 rounded-full border border-cyan-400/15 bg-cyan-400/[0.04] px-3 py-1.5">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_9px_rgba(103,232,249,0.7)]"
            />

            <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-cyan-200/70">
              Active
            </span>
          </div>
        </SettingRow>

        <div className="pt-5">
          {!deleteOpen ? (
            <div className="rounded-2xl border border-red-400/15 bg-red-400/[0.025] p-4 sm:p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-red-400 shadow-[0_0_8px_rgba(248,113,113,0.55)]"
                    />

                    <p className="text-sm font-medium text-red-200">
                      Delete account
                    </p>
                  </div>

                  <p className="mt-1 max-w-xl text-xs leading-5 text-white/35">
                    Permanently delete your GreyHatZ account and all data owned
                    by it. This action cannot be undone.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setDeleteOpen(true)}
                  disabled={deleting || signingOut}
                  className={[
                    "w-full shrink-0 rounded-xl border",
                    "border-red-400/20",
                    "bg-red-400/[0.06]",
                    "px-4 py-2.5 text-sm font-medium",
                    "text-red-200",
                    "transition-all duration-200",
                    "hover:border-red-400/30",
                    "hover:bg-red-400/[0.12]",
                    "focus-visible:outline-none",
                    "focus-visible:ring-2",
                    "focus-visible:ring-red-400/30",
                    "active:scale-[0.98]",
                    "disabled:cursor-not-allowed",
                    "disabled:opacity-40",
                    "sm:w-auto",
                  ].join(" ")}
                >
                  Delete account
                </button>
              </div>
            </div>
          ) : (
            <div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="delete-account-title"
              aria-describedby="delete-account-description"
              className="rounded-2xl border border-red-400/20 bg-red-400/[0.035] p-4 shadow-[0_12px_40px_rgba(248,113,113,0.04)] sm:p-5"
            >
              <div className="flex items-start gap-3">
                <div
                  aria-hidden="true"
                  className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-red-400/20 bg-red-400/10 text-sm font-bold text-red-300"
                >
                  !
                </div>

                <div className="min-w-0">
                  <p
                    id="delete-account-title"
                    className="text-sm font-semibold text-red-200"
                  >
                    Confirm account deletion
                  </p>

                  <p
                    id="delete-account-description"
                    className="mt-1 text-xs leading-5 text-white/40"
                  >
                    Your account, projects, findings, conversations, messages,
                    settings, and other owned data will be permanently deleted.
                  </p>
                </div>
              </div>

              <div className="mt-5 grid gap-5">
                <div>
                  <label
                    htmlFor="delete-current-password"
                    className="text-xs font-medium text-white/55"
                  >
                    Current password
                  </label>

                  <p className="mb-2 mt-1 text-xs text-white/25">
                    Required to authorize account deletion.
                  </p>

                  <Input
                    id="delete-current-password"
                    type="password"
                    value={deletePassword}
                    onChange={(event) => setDeletePassword(event.target.value)}
                    disabled={deleting}
                    autoComplete="current-password"
                    placeholder="Current password"
                    className="focus:border-red-400/30 focus:bg-red-400/[0.02]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="delete-confirmation"
                    className="text-xs font-medium text-white/55"
                  >
                    Confirmation
                  </label>

                  <p className="mb-2 mt-1 text-xs text-white/25">
                    Type{" "}
                    <span className="font-semibold text-red-200">DELETE</span>{" "}
                    to continue.
                  </p>

                  <Input
                    id="delete-confirmation"
                    value={deleteConfirmation}
                    onChange={(event) =>
                      setDeleteConfirmation(event.target.value)
                    }
                    disabled={deleting}
                    placeholder="DELETE"
                    autoComplete="off"
                    className="focus:border-red-400/30 focus:bg-red-400/[0.02]"
                  />
                </div>
              </div>

              <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={cancelDelete}
                  disabled={deleting}
                  className={[
                    "w-full rounded-xl border",
                    "border-white/[0.08]",
                    "px-4 py-2.5 text-sm text-white/55",
                    "transition-all duration-200",
                    "hover:bg-white/[0.04]",
                    "hover:text-white",
                    "focus-visible:outline-none",
                    "focus-visible:ring-2",
                    "focus-visible:ring-white/20",
                    "disabled:cursor-not-allowed",
                    "disabled:opacity-40",
                    "sm:w-auto",
                  ].join(" ")}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleDeleteAccount}
                  disabled={
                    deleteConfirmation !== "DELETE" ||
                    !deletePassword ||
                    deleting ||
                    signingOut
                  }
                  className={[
                    "w-full rounded-xl border",
                    "border-red-400/20",
                    "bg-red-500/[0.75]",
                    "px-4 py-2.5 text-sm font-medium",
                    "text-white",
                    "transition-all duration-200",
                    "hover:bg-red-500",
                    "focus-visible:outline-none",
                    "focus-visible:ring-2",
                    "focus-visible:ring-red-400/40",
                    "active:scale-[0.98]",
                    "disabled:cursor-not-allowed",
                    "disabled:opacity-30",
                    "sm:w-auto",
                  ].join(" ")}
                >
                  {deleting ? "Deleting account..." : "Permanently delete"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </SettingsCard>
  );
}

export default function SettingsPage() {
  const [toast, setToast] = useState("");

  const [activeSection, setActiveSection] = useState("account");

  const showToast = useCallback((message) => {
    setToast(typeof message === "string" ? message : "Something went wrong");
  }, []);

  useEffect(() => {
    if (!toast) return;

    const timeout = setTimeout(() => {
      setToast("");
    }, 3200);

    return () => clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    let frame = 0;
    const sections = ["account", "appearance", "ai", "password", "security"];

    const syncActiveSection = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const activePosition = 160;
        let visibleSection = sections[0];

        for (const section of sections) {
          const element = document.getElementById(`settings-${section}`);
          if (
            element &&
            element.getBoundingClientRect().top <= activePosition
          ) {
            visibleSection = section;
          }
        }

        if (
          window.innerHeight + window.scrollY >=
          document.documentElement.scrollHeight - 2
        ) {
          visibleSection = sections[sections.length - 1];
        }

        setActiveSection(visibleSection);
      });
    };

    syncActiveSection();
    window.addEventListener("scroll", syncActiveSection, { passive: true });
    window.addEventListener("resize", syncActiveSection);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", syncActiveSection);
      window.removeEventListener("resize", syncActiveSection);
    };
  }, []);

  const handleSectionChange = useCallback((section) => {
    setActiveSection(section);

    const element = document.getElementById(`settings-${section}`);

    if (element) {
      const reduceMotion = window.matchMedia?.(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      element.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "start",
      });
    }
  }, []);

  return (
    <div
      className={[
        "relative min-h-screen min-w-0",
        "overflow-x-clip",
        "bg-black text-white",
      ].join(" ")}
    >
      <Background />

      <Sidebar />
      <Topbar />

      <main
        className={[
          "relative z-10 min-h-screen",
          "min-w-0 w-full",
          "overflow-x-clip",
          "px-3 pb-20 pt-20",
          "sm:px-6 sm:pt-24",
          "lg:ml-64",
          "lg:w-[calc(100%-16rem)]",
          "lg:px-8 lg:pt-24",
        ].join(" ")}
      >
        <div className="mx-auto w-full min-w-0 max-w-7xl">
          <header
            className={[
              "relative mb-6 overflow-hidden",
              "border-b border-white/[0.07]",
              "pb-6 sm:mb-8 sm:pb-7",
            ].join(" ")}
          >
            <div
              aria-hidden="true"
              className={[
                "pointer-events-none absolute",
                "-right-20 -top-28",
                "h-56 w-56 rounded-full",
                "bg-violet-500/[0.07]",
                "blur-3xl",
              ].join(" ")}
            />

            <div
              className={[
                "relative flex flex-col gap-5",
                "sm:flex-row sm:items-end",
                "sm:justify-between",
              ].join(" ")}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={[
                      "h-1.5 w-1.5 shrink-0 rounded-full",
                      "bg-cyan-300",
                      "shadow-[0_0_10px_rgba(103,232,249,0.7)]",
                    ].join(" ")}
                  />

                  <p className="text-[9px] font-bold uppercase tracking-[0.24em] text-cyan-300/55 sm:text-[10px]">
                    GreyHatZ / Control center
                  </p>
                </div>

                <h1
                  className={[
                    "mt-2 text-3xl font-semibold",
                    "tracking-[-0.03em] text-white",
                    "sm:text-4xl",
                  ].join(" ")}
                >
                  Settings
                </h1>

                <p
                  className={[
                    "mt-2 max-w-xl text-xs leading-5",
                    "text-white/35",
                    "sm:text-sm sm:leading-6",
                  ].join(" ")}
                >
                  Configure your GreyHatZ environment, AI behavior, account, and
                  security controls.
                </p>
              </div>

              <div
                className={[
                  "flex w-fit items-center gap-2",
                  "self-start rounded-full border",
                  "border-cyan-400/15",
                  "bg-cyan-400/[0.03]",
                  "px-3 py-1.5",
                  "text-[9px] font-medium uppercase",
                  "tracking-[0.18em]",
                  "text-cyan-200/60",
                  "shadow-[0_0_20px_rgba(0,220,255,0.04)]",
                  "sm:self-auto",
                ].join(" ")}
              >
                <span
                  aria-hidden="true"
                  className={[
                    "h-1.5 w-1.5 rounded-full",
                    "bg-cyan-300",
                    "shadow-[0_0_8px_rgba(103,232,249,0.5)]",
                  ].join(" ")}
                />
                GreyHatZ online
              </div>
            </div>

            <div
              className={[
                "relative mt-6 flex flex-wrap",
                "items-center gap-x-5 gap-y-2",
                "text-[9px] uppercase tracking-[0.16em]",
                "text-white/20",
              ].join(" ")}
            >
              <span>Security Intelligence</span>

              <span
                aria-hidden="true"
                className="h-1 w-1 rounded-full bg-violet-400/50"
              />

              <span>Grey Hat Scout</span>

              <span
                aria-hidden="true"
                className="h-1 w-1 rounded-full bg-cyan-400/50"
              />

              <span>Configuration Layer</span>
            </div>
          </header>

          <div
            className={[
              "grid min-w-0 grid-cols-1",
              "gap-4 sm:gap-6",
              "lg:grid-cols-[210px_minmax(0,1fr)]",
            ].join(" ")}
          >
            <SettingsNav
              active={activeSection}
              onChange={handleSectionChange}
            />

            <div className="min-w-0 space-y-5">
              <div id="settings-account" className="scroll-mt-24">
                <AccountSettings showToast={showToast} />
              </div>

              <div id="settings-appearance" className="scroll-mt-24">
                <AppearanceSettings showToast={showToast} />
              </div>

              <div id="settings-ai" className="scroll-mt-24">
                <AISettings />
              </div>

              <div id="settings-password" className="scroll-mt-24">
                <PasswordSettings showToast={showToast} />
              </div>

              <div id="settings-security" className="scroll-mt-24">
                <SecuritySettings showToast={showToast} />
              </div>
            </div>
          </div>

          <footer
            className={[
              "mt-10 border-t border-white/[0.06]",
              "pt-5",
              "flex flex-col gap-3",
              "sm:flex-row sm:items-center",
              "sm:justify-between",
            ].join(" ")}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="shrink-0">
                <GreyHatZLogo size="xs" />
              </div>

              <span className="truncate text-[9px] font-bold uppercase tracking-[0.18em] text-white/20">
                GREYHATZ // SECURITY INTELLIGENCE
              </span>
            </div>

            <span className="text-[9px] uppercase tracking-[0.14em] text-white/15">
              Configuration layer / v1.0
            </span>
          </footer>
        </div>
      </main>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={[
            "fixed inset-x-3 bottom-4 z-[100]",
            "max-w-sm rounded-xl border",
            "border-cyan-400/15",
            "bg-[#09090b]/95",
            "px-4 py-3",
            "text-sm text-white",
            "shadow-[0_15px_50px_rgba(0,0,0,0.45)]",
            "backdrop-blur-xl",
            "sm:inset-x-auto",
            "sm:right-5 sm:bottom-5",
          ].join(" ")}
        >
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className={[
                "flex h-5 w-5 shrink-0",
                "items-center justify-center",
                "rounded-full",
                "border border-cyan-400/15",
                "bg-cyan-400/[0.06]",
              ].join(" ")}
            >
              <span
                className={[
                  "h-1.5 w-1.5 rounded-full",
                  "bg-cyan-300",
                  "shadow-[0_0_8px_rgba(103,232,249,0.6)]",
                ].join(" ")}
              />
            </span>

            <span className="min-w-0 break-words text-xs text-white/80">
              {toast}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
