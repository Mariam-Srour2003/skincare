import Link from "next/link";
import { redirect } from "next/navigation";
import { Sparkles } from "lucide-react";
import { AuthForm } from "@/components/forms/auth-form";
import { getSessionUser } from "@/lib/auth";

export default async function Page() {
  const user = await getSessionUser();
  if (user) redirect("/dashboard");

  return (
    <div className="hero-bg flex min-h-screen flex-col items-center justify-center gap-6 px-4 py-10">
      <div className="flex items-center gap-2">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-pink-400 text-white shadow-sm">
          <Sparkles className="h-5 w-5" />
        </span>
        <span className="section-title text-2xl text-slate-900">Skincare Tracker</span>
      </div>
      <AuthForm mode="register" />
      <p className="text-center text-sm text-slate-600">
        Already have an account? <Link href="/login" className="font-semibold text-sky-600">Sign in</Link>
      </p>
    </div>
  );
}
