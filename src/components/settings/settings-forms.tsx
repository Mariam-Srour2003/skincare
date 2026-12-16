"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Bell, CalendarPlus, Download, KeyRound, Monitor, Moon, Sun, User } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Field } from "@/components/ui/field";
import { cn } from "@/lib/utils";

async function patchSettings(body: Record<string, unknown>) {
  const res = await fetch("/api/settings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const data = res ? await res.json().catch(() => ({})) : {};
  if (!res?.ok) throw new Error(data.error || "Could not save. Check your connection.");
}

function SectionTitle({ icon, title, subtitle }: { icon: React.ReactNode; title: string; subtitle?: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="rounded-lg bg-sky-50 p-2 text-sky-600">{icon}</span>
      <div>
        <h2 className="font-semibold text-slate-900">{title}</h2>
        {subtitle ? <p className="text-sm text-slate-600">{subtitle}</p> : null}
      </div>
    </div>
  );
}

export function ProfileSettings({ name, email, timezone }: { name: string; email: string; timezone: string }) {
  const router = useRouter();
  const [value, setValue] = useState(name);
  const [tz, setTz] = useState(timezone);
  const [saving, setSaving] = useState(false);

  const zones = useMemo(() => {
    try {
      const list = Intl.supportedValuesOf("timeZone");
      return list.includes(timezone) ? list : [timezone, ...list];
    } catch {
      return [timezone, "UTC"];
    }
  }, [timezone]);

  // Read on the client only (the server's timezone is not the user's).
  const deviceTz = useSyncExternalStore(
    () => () => {},
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    () => null,
  );

  const save = async () => {
    setSaving(true);
    try {
      await patchSettings({ name: value, timezone: tz });
      toast.success("Profile saved");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="space-y-4 p-4 sm:p-6">
      <SectionTitle icon={<User className="h-4 w-4" />} title="Profile" subtitle={email} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name">
          <Input value={value} onChange={(e) => setValue(e.target.value)} maxLength={80} />
        </Field>
        <Field
          label="Timezone"
          hint={
            deviceTz && deviceTz !== tz ? (
              <button type="button" className="font-semibold text-sky-600" onClick={() => setTz(deviceTz)}>
                Use this device&apos;s timezone ({deviceTz})
              </button>
            ) : (
              "Decides when your day starts and ends."
            )
          }
        >
          <Select value={tz} onChange={(e) => setTz(e.target.value)}>
            {zones.map((z) => (
              <option key={z} value={z}>
                {z.replace(/_/g, " ")}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Button onClick={save} disabled={saving || (value === name && tz === timezone)}>
        {saving ? "Saving…" : "Save profile"}
      </Button>
    </Card>
  );
}

export function ReminderSettings({ morning, night }: { morning: string | null; night: string | null }) {
  const router = useRouter();
  const [m, setM] = useState(morning ?? "");
  const [n, setN] = useState(night ?? "");
  const [saving, setSaving] = useState(false);
  const saved = (morning ?? "") === m && (night ?? "") === n;

  const save = async () => {
    setSaving(true);
    try {
      await patchSettings({ morningReminder: m || null, nightReminder: n || null });
      toast.success("Reminder times saved");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="space-y-4 p-4 sm:p-6">
      <SectionTitle icon={<Bell className="h-4 w-4" />} title="Reminders" subtitle="Get a nudge from your phone's calendar — works even when the app is closed." />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Morning routine at">
          <Input type="time" value={m} onChange={(e) => setM(e.target.value)} />
        </Field>
        <Field label="Night routine at">
          <Input type="time" value={n} onChange={(e) => setN(e.target.value)} />
        </Field>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={save} disabled={saving || saved}>
          {saving ? "Saving…" : "Save times"}
        </Button>
        {saved && (morning || night) ? (
          <a href="/api/reminders/calendar">
            <Button variant="secondary" type="button">
              <CalendarPlus className="mr-1.5 h-4 w-4" /> Add to my calendar
            </Button>
          </a>
        ) : null}
      </div>
      <p className="text-xs text-slate-500">
        This downloads a calendar file with daily alarms. Open it on your phone and tap <em>Add all</em>. If you change the times, add it again and delete the old events.
      </p>
    </Card>
  );
}

export function AppearanceSettings() {
  const { theme: rawTheme, setTheme } = useTheme();
  // The theme is only known in the browser; render nothing selected on the server, then the real value.
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  const theme = mounted ? rawTheme : undefined;
  const options = [
    { value: "light", label: "Light", Icon: Sun },
    { value: "dark", label: "Dark", Icon: Moon },
    { value: "system", label: "Auto", Icon: Monitor },
  ];
  return (
    <Card className="space-y-4 p-4 sm:p-6">
      <SectionTitle icon={<Sun className="h-4 w-4" />} title="Appearance" />
      <div className="grid grid-cols-3 gap-2">
        {options.map(({ value, label, Icon }) => (
          <button
            key={value}
            type="button"
            onClick={() => setTheme(value)}
            aria-pressed={theme === value}
            className={cn(
              "flex flex-col items-center gap-1 rounded-xl border py-3 text-sm font-medium",
              theme === value ? "border-sky-500 bg-sky-50 text-sky-800 dark:text-sky-200" : "border-slate-200 text-slate-600",
            )}
          >
            <Icon className="h-5 w-5" /> {label}
          </button>
        ))}
      </div>
    </Card>
  );
}

export function PasswordSettings() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (next.length < 8) return toast.error("New password must be at least 8 characters");
    setSaving(true);
    const res = await fetch("/api/auth/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword: current, newPassword: next }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setSaving(false);
    if (!res?.ok) return toast.error(data.error || "Could not change password");
    setCurrent("");
    setNext("");
    toast.success("Password changed");
  };

  return (
    <Card className="space-y-4 p-4 sm:p-6">
      <SectionTitle icon={<KeyRound className="h-4 w-4" />} title="Password" />
      <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
        <Field label="Current password">
          <Input type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
        </Field>
        <Field label="New password" hint="At least 8 characters.">
          <Input type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
        </Field>
        <div>
          <Button type="submit" disabled={saving || !current || !next}>
            {saving ? "Saving…" : "Change password"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

export function DataSettings() {
  return (
    <Card className="space-y-4 p-4 sm:p-6">
      <SectionTitle icon={<Download className="h-4 w-4" />} title="Your data" subtitle="Download your full history: every step, plus your skin journal." />
      <a href="/api/export/history">
        <Button variant="secondary" type="button">
          <Download className="mr-1.5 h-4 w-4" /> Export CSV
        </Button>
      </a>
    </Card>
  );
}
