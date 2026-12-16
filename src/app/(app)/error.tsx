"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Card className="mx-auto max-w-md space-y-3 p-6 text-center">
      <h1 className="section-title text-2xl text-slate-900">Something went wrong</h1>
      <p className="text-sm text-slate-600">Your data is safe. This is usually a connection or database hiccup — try again in a moment.</p>
      <Button onClick={reset}>Try again</Button>
    </Card>
  );
}
