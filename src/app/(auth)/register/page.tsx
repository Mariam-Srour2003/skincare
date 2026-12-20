import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/forms/auth-form";
import { getSessionUser } from "@/lib/auth";

export const metadata = { title: "Create account" };

export default async function RegisterPage() {
  const user = await getSessionUser();
  if (user) redirect("/dashboard");

  return (
    <>
      <h1 className="font-display text-4xl font-bold">Start your routine</h1>
      <p className="mt-2 text-muted">Add your products, build a morning and night routine, and track how your skin responds.</p>
      <AuthForm mode="register" />
      <p className="mt-8 text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-bold text-sage underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </>
  );
}
