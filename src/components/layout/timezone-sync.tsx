"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

async function saveTimezone(timezone: string) {
  const res = await fetch("/api/settings", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ timezone }),
  });
  return res.ok;
}

/**
 * Keeps the account's timezone in step with the device, so "today" is the user's real day.
 * - still on the UTC default -> adopt the device timezone silently
 * - different saved timezone (e.g. travelling) -> ask once per session
 */
export function TimezoneSync({ savedTimezone }: { savedTimezone: string }) {
  const router = useRouter();

  useEffect(() => {
    let device: string;
    try {
      device = Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {
      return;
    }
    if (!device || device === savedTimezone) return;

    if (savedTimezone === "UTC") {
      saveTimezone(device).then((ok) => ok && router.refresh());
      return;
    }

    const key = `tz-prompted:${device}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // storage unavailable (private mode) — prompting each load is acceptable
    }

    toast(`Your device is set to ${device}, but your account uses ${savedTimezone}.`, {
      duration: 15000,
      action: {
        label: "Switch",
        onClick: () => saveTimezone(device).then((ok) => (ok ? (toast.success("Timezone updated"), router.refresh()) : toast.error("Could not update timezone"))),
      },
    });
  }, [savedTimezone, router]);

  return null;
}
