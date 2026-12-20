"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Field } from "@/components/ui/field";

export function ProfileForm({ name, timezone }: { name: string; timezone: string }) {
  const router = useRouter();
  const [values, setValues] = useState({ name, timezone });
  const [saving, setSaving] = useState(false);
  const zones = useMemo(() => {
    try {
      return (Intl as unknown as { supportedValuesOf: (k: string) => string[] }).supportedValuesOf("timeZone");
    } catch {
      return [timezone];
    }
  }, [timezone]);
  const [deviceZone, setDeviceZone] = useState<string | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setDeviceZone(Intl.DateTimeFormat().resolvedOptions().timeZone), []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    setSaving(false);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return toast.error(data.error || "Couldn't save your profile");
    toast.success("Profile saved");
    router.refresh();
  };

  return (
    <form onSubmit={save} className="space-y-5">
      <Field label="Name" htmlFor="profile-name">
        <Input id="profile-name" value={values.name} maxLength={80} onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))} />
      </Field>
      <Field
        label="Time zone"
        htmlFor="profile-tz"
        hint="Decides when your day starts, so late-night routines count for the right day."
      >
        <Select id="profile-tz" value={values.timezone} onChange={(e) => setValues((v) => ({ ...v, timezone: e.target.value }))}>
          {!zones.includes(values.timezone) ? <option value={values.timezone}>{values.timezone}</option> : null}
          {zones.map((z) => (
            <option key={z} value={z}>
              {z.replace(/_/g, " ")}
            </option>
          ))}
        </Select>
      </Field>
      {deviceZone && deviceZone !== values.timezone ? (
        <p className="text-sm">
          This device is set to <span className="font-bold">{deviceZone.replace(/_/g, " ")}</span>.{" "}
          <button
            type="button"
            className="font-bold text-sage underline underline-offset-4"
            onClick={() => setValues((v) => ({ ...v, timezone: deviceZone }))}
          >
            Use it
          </button>
        </p>
      ) : null}
      <Button type="submit" disabled={saving}>
        {saving ? "Saving…" : "Save profile"}
      </Button>
    </form>
  );
}

export function PasswordForm() {
  const [values, setValues] = useState({ currentPassword: "", newPassword: "" });
  const [saving, setSaving] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/auth/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    setSaving(false);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return toast.error(data.error || "Couldn't change your password");
    setValues({ currentPassword: "", newPassword: "" });
    toast.success("Password changed");
  };

  return (
    <form onSubmit={save} className="space-y-5">
      <Field label="Current password" htmlFor="pw-current">
        <Input
          id="pw-current"
          type="password"
          autoComplete="current-password"
          value={values.currentPassword}
          onChange={(e) => setValues((v) => ({ ...v, currentPassword: e.target.value }))}
        />
      </Field>
      <Field label="New password" htmlFor="pw-new" hint="At least 8 characters">
        <Input
          id="pw-new"
          type="password"
          autoComplete="new-password"
          value={values.newPassword}
          onChange={(e) => setValues((v) => ({ ...v, newPassword: e.target.value }))}
        />
      </Field>
      <Button type="submit" disabled={saving || !values.currentPassword || values.newPassword.length < 8}>
        {saving ? "Changing…" : "Change password"}
      </Button>
    </form>
  );
}

export function LogoutButton() {
  const router = useRouter();
  return (
    <Button
      variant="outline"
      onClick={async () => {
        const res = await fetch("/api/auth/logout", { method: "POST" });
        if (!res.ok) return toast.error("Couldn't log out. Try again.");
        router.push("/login");
        router.refresh();
      }}
    >
      <LogOut aria-hidden /> Log out
    </Button>
  );
}
