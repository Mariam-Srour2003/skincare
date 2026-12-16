import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
      <h1 className="section-title text-3xl text-slate-900">Page not found</h1>
      <p className="text-sm text-slate-600">It may have been deleted, or the link is wrong.</p>
      <Link href="/dashboard" className="rounded-xl bg-sky-500 px-4 py-2 text-sm font-semibold text-white">
        Go to today
      </Link>
    </div>
  );
}
