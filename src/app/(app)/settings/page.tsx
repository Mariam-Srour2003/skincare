import { getSessionUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { AppearanceSettings, DataSettings, PasswordSettings, ProfileSettings, ReminderSettings } from "@/components/settings/settings-forms";

export default async function SettingsPage() {
  const user = await getSessionUser();
  if (!user) return null;

  return (
    <section className="mx-auto max-w-3xl space-y-4">
      <PageHeader title="Settings" />
      <ProfileSettings name={user.name} email={user.email} timezone={user.timezone} />
      <ReminderSettings morning={user.morningReminder} night={user.nightReminder} />
      <AppearanceSettings />
      <PasswordSettings />
      <DataSettings />
    </section>
  );
}
