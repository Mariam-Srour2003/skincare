import { Brand } from "@/components/layout/brand";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_minmax(420px,44%)]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Brand href="/login" />
        <div className="flex flex-1 items-center py-12">
          <div className="w-full max-w-sm">{children}</div>
        </div>
      </div>

      {/* Morning above, night below: the two halves of every day in the app. */}
      <div aria-hidden className="relative hidden overflow-hidden lg:grid lg:grid-rows-2">
        <div className="relative flex items-end bg-dawn-soft px-12 pb-10">
          <svg viewBox="0 0 200 200" className="absolute -right-10 -top-10 size-72 text-dawn opacity-80">
            <circle cx="100" cy="100" r="54" fill="currentColor" />
            {Array.from({ length: 12 }).map((_, i) => {
              const a = (i * Math.PI) / 6;
              return (
                <line
                  key={i}
                  x1={100 + Math.cos(a) * 70}
                  y1={100 + Math.sin(a) * 70}
                  x2={100 + Math.cos(a) * 90}
                  y2={100 + Math.sin(a) * 90}
                  stroke="currentColor"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
              );
            })}
          </svg>
          <div className="relative">
            <p className="font-display text-6xl font-bold text-dawn-ink">Morning</p>
            <p className="mt-2 max-w-xs text-dawn-ink/80">Cleanse, treat, protect. Tick each step as you go.</p>
          </div>
        </div>
        <div className="relative flex items-end bg-dusk px-12 pb-10">
          <svg viewBox="0 0 200 200" className="absolute -right-6 top-8 size-56 text-lavender">
            <path d="M130 30a75 75 0 1 0 40 120A62 62 0 0 1 130 30Z" fill="currentColor" opacity="0.9" />
            <circle cx="40" cy="60" r="3" fill="currentColor" />
            <circle cx="70" cy="140" r="2" fill="currentColor" />
            <circle cx="20" cy="120" r="2.5" fill="currentColor" />
          </svg>
          <div className="relative">
            <p className="font-display text-6xl font-bold text-lavender">Night</p>
            <p className="mt-2 max-w-xs text-lavender/80">Repair while you sleep, then see how your skin is doing over time.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
