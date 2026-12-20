import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/forms/auth-form";
import { getSessionUser } from "@/lib/auth";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) redirect("/dashboard");

  return (
    <>
      <h1 className="font-display text-4xl font-bold">Welcome back</h1>
      <p className="mt-2 text-muted">Sign in to pick up today&apos;s routine.</p>
      <AuthForm mode="login" />
      <p className="mt-8 text-sm text-muted">
        New here?{" "}
        <Link href="/register" className="font-bold text-sage underline-offset-4 hover:underline">
          Create an account
        </Link>
      </p>
    </>
  );
}
