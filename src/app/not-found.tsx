import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="grid min-h-[70vh] place-items-center px-6 text-center">
      <div>
        <p className="font-display text-7xl font-bold text-sage">404</p>
        <h1 className="mt-3 font-display text-2xl font-bold">This page doesn&apos;t exist</h1>
        <p className="mt-2 text-muted">It may have been deleted, or the link is wrong.</p>
        <Link href="/dashboard" className={buttonVariants({ className: "mt-6" })}>
          Go to Today
        </Link>
      </div>
    </div>
  );
}
