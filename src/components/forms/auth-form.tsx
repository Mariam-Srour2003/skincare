"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { loginSchema, registerSchema } from "@/lib/validators/auth";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";

type Mode = "login" | "register";
type Values = z.input<typeof registerSchema>;

function deviceTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<Values>({
    // Login doesn't have a name field; validate with the matching schema.
    resolver: zodResolver((mode === "login" ? loginSchema : registerSchema) as typeof registerSchema),
    defaultValues: mode === "login" ? { email: "", password: "" } : { name: "", email: "", password: "" },
  });
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const response = await fetch(mode === "login" ? "/api/auth/login" : "/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, timezone: deviceTimezone() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        toast.error(data.error || "Something went wrong. Please try again.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      toast.error("Can't reach the server. Check your connection.");
    }
  });

  return (
    <Card className="w-full max-w-md p-6 sm:p-8">
      <h1 className="section-title text-3xl text-slate-900">{mode === "login" ? "Welcome back" : "Create your account"}</h1>
      <p className="mt-2 text-sm text-slate-600">
        {mode === "login" ? "Sign in to tick off today's routine." : "Build your routine, stick to it, and see your skin change."}
      </p>

      <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
        {mode === "register" ? (
          <Field label="Name" error={errors.name?.message}>
            <Input autoComplete="name" {...form.register("name")} />
          </Field>
        ) : null}

        <Field label="Email" error={errors.email?.message}>
          <Input type="email" inputMode="email" autoComplete="email" autoCapitalize="none" {...form.register("email")} />
        </Field>

        <Field label="Password" error={errors.password?.message} hint={mode === "register" ? "At least 8 characters." : undefined}>
          <div className="relative">
            <Input
              type={showPassword ? "text" : "password"}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              className="pr-11"
              {...form.register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-500"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </Field>

        <Button type="submit" size="lg" className="w-full" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
        </Button>
      </form>
    </Card>
  );
}
