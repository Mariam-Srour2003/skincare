import { Download } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { LogoutButton, PasswordForm, ProfileForm } from "@/components/settings/settings-forms";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await getSessionUser();
  if (!user) return null;

  return (
    <div className="space-y-8">
      <PageHeader title="Settings" description={user.email} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <CardHeader title="Profile" />
          <div className="mt-5">
            <ProfileForm name={user.name} timezone={user.timezone} />
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <CardHeader title="Password" />
          <div className="mt-5">
            <PasswordForm />
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <CardHeader title="Appearance" />
          <div className="mt-5">
            <ThemeToggle />
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <CardHeader title="Your data" description="Download everything you've tracked." />
          <div className="mt-5 flex flex-wrap gap-2">
            <a href="/api/export/history" className={buttonVariants({ variant: "outline" })}>
              <Download aria-hidden /> History (CSV)
            </a>
            <a href="/api/export/all" className={buttonVariants({ variant: "outline" })}>
              <Download aria-hidden /> Full backup (JSON)
            </a>
          </div>
        </Card>
      </div>

      <div className="border-t border-line pt-6">
        <LogoutButton />
      </div>
    </div>
  );
}
