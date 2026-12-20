import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Droplet, Star } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { addDaysToKey, formatKey, keyFromDate, keyToDate, todayKey } from "@/lib/dates";
import { detectGroups, expiryInfo, GROUP_LABELS, splitIngredients } from "@/lib/ingredients";
import {
  CATEGORY_LABELS,
  PERIOD_LABELS,
  RECOMMENDATION_LABELS,
  TIME_LABELS,
  describeFrequency,
} from "@/lib/constants";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProductActions } from "@/components/products/product-actions";
import { ProductNotes } from "@/components/products/product-notes";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getSessionUser();
  const p = user
    ? await prisma.product.findFirst({ where: { id: decodeURIComponent(id), userId: user.id }, select: { name: true } })
    : null;
  return { title: p?.name ?? "Product" };
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[9rem_1fr] gap-3 py-2.5 text-sm">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}

const dash = <span className="text-muted">Not set</span>;

export default async function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return null;

  const { id } = await params;
  const product = await prisma.product.findFirst({
    where: { id: decodeURIComponent(id), userId: user.id },
    include: {
      productNotes: { orderBy: [{ date: "desc" }, { createdAt: "desc" }] },
      routineItems: { where: { routine: { archivedAt: null } }, include: { routine: true } },
    },
  });
  if (!product) notFound();

  const today = todayKey(user.timezone);
  const since = addDaysToKey(today, -27);
  const [completedTotal, completed28, lastUse] = await Promise.all([
    prisma.dailyLogItem.count({ where: { productId: product.id, completed: true } }),
    prisma.dailyLogItem.count({
      where: { productId: product.id, completed: true, dailyLog: { date: { gte: keyToDate(since), lte: keyToDate(today) } } },
    }),
    prisma.dailyLogItem.findFirst({
      where: { productId: product.id, completed: true },
      orderBy: { dailyLog: { date: "desc" } },
      include: { dailyLog: { select: { date: true } } },
    }),
  ]);

  const expiry = expiryInfo(product.openedAt, product.paoMonths, today);
  const ingredients = splitIngredients(product.keyIngredients);
  const groups = detectGroups(product);
  const frequency = describeFrequency(product);
  const expected28 = product.frequencyPerWeek && !product.asNeeded ? product.frequencyPerWeek * 4 : null;
  const costPerUse = product.price && completedTotal ? product.price / completedTotal : null;

  return (
    <div className="space-y-8">
      <Link href="/products" className="inline-flex items-center gap-1.5 text-sm font-bold text-muted hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> Products
      </Link>

      <div className="grid gap-8 md:grid-cols-[minmax(0,320px)_1fr]">
        <div className="aspect-square overflow-hidden rounded-3xl border border-line bg-surface-2">
          {product.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={product.imageUrl} alt={product.name} className="size-full object-cover" />
          ) : (
            <div className="grid size-full place-items-center text-muted">
              <Droplet className="size-12" aria-hidden />
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div>
            <p className="text-muted">{product.brand}</p>
            <h1 className="font-display text-[2.25rem] font-bold sm:text-5xl">{product.name}</h1>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Badge>{CATEGORY_LABELS[product.category]}</Badge>
              <Badge tone={product.timeOfUse === "NIGHT" ? "dusk" : product.timeOfUse === "MORNING" ? "dawn" : "neutral"}>
                {TIME_LABELS[product.timeOfUse]}
              </Badge>
              {product.recommendation ? (
                <Badge
                  tone={
                    product.recommendation === "RECOMMENDED" ? "sage" : product.recommendation === "NOT_RECOMMENDED" ? "danger" : "warn"
                  }
                >
                  {RECOMMENDATION_LABELS[product.recommendation]}
                </Badge>
              ) : null}
              {expiry?.status === "expired" ? <Badge tone="danger">Expired</Badge> : null}
              {expiry?.status === "soon" ? <Badge tone="warn">Expires in {expiry.daysLeft} days</Badge> : null}
            </div>
            {product.rating ? (
              <p className="mt-3 flex items-center gap-0.5 text-dawn" aria-label={`Rated ${product.rating} out of 5`}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} className={cn("size-5", n <= product.rating! ? "fill-current" : "text-line")} aria-hidden />
                ))}
              </p>
            ) : null}
          </div>

          <ProductActions
            id={product.id}
            initial={{ isFavorite: product.isFavorite, runningLow: product.runningLow, isActive: product.isActive }}
          />

          <dl className="grid grid-cols-3 gap-3">
            <div className="rounded-2xl bg-surface-2 p-4">
              <dt className="text-[13px] text-muted">Used, last 4 weeks</dt>
              <dd className="mt-1 font-display text-2xl font-bold">
                {completed28}
                {expected28 ? <span className="text-base text-muted"> / {expected28}</span> : null}
              </dd>
            </div>
            <div className="rounded-2xl bg-surface-2 p-4">
              <dt className="text-[13px] text-muted">Used in total</dt>
              <dd className="mt-1 font-display text-2xl font-bold">{completedTotal}</dd>
            </div>
            <div className="rounded-2xl bg-surface-2 p-4">
              <dt className="text-[13px] text-muted">Last used</dt>
              <dd className="mt-1 font-display text-lg font-bold">
                {lastUse ? formatKey(keyFromDate(lastUse.dailyLog.date), { month: "short", day: "numeric" }) : "Not yet"}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold">How to use it</h2>
          <dl className="mt-2 divide-y divide-line">
            <Row label="When">{TIME_LABELS[product.timeOfUse]}</Row>
            <Row label="How often">{frequency ?? dash}</Row>
            <Row label="Amount">{product.amountPerUse ?? dash}</Row>
            <Row label="How to apply">
              {product.howToUse ? <span className="whitespace-pre-line">{product.howToUse}</span> : dash}
            </Row>
          </dl>
        </Card>

        <Card className="p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold">Recommendation</h2>
          <dl className="mt-2 divide-y divide-line">
            <Row label="Status">{product.recommendation ? RECOMMENDATION_LABELS[product.recommendation] : dash}</Row>
            <Row label="Who or why">
              {product.recommendationNote ? <span className="whitespace-pre-line">{product.recommendationNote}</span> : dash}
            </Row>
          </dl>
        </Card>

        <Card className="p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold">Ingredients</h2>
          {ingredients.length ? (
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {ingredients.map((i) => (
                <li key={i} className="rounded-full border border-line px-3 py-1 text-sm">
                  {i}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-muted">No key ingredients added.</p>
          )}
          {groups.length ? (
            <p className="mt-4 flex flex-wrap items-center gap-1.5 text-[13px] text-muted">
              Actives checked in your routines:
              {groups.map((g) => (
                <Badge key={g} tone="sage">
                  {GROUP_LABELS[g]}
                </Badge>
              ))}
            </p>
          ) : null}
        </Card>

        <Card className="p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold">Shelf life and cost</h2>
          <dl className="mt-2 divide-y divide-line">
            <Row label="Opened">
              {product.openedAt ? formatKey(keyFromDate(product.openedAt), { month: "long", day: "numeric", year: "numeric" }) : dash}
            </Row>
            <Row label="Use within">{product.paoMonths ? `${product.paoMonths} months` : dash}</Row>
            <Row label="Expires">
              {expiry ? (
                <span className={cn(expiry.status === "expired" && "font-bold text-danger", expiry.status === "soon" && "font-bold text-warn")}>
                  {formatKey(expiry.expiresKey, { month: "long", day: "numeric", year: "numeric" })}
                </span>
              ) : (
                dash
              )}
            </Row>
            <Row label="Price">{product.price !== null ? product.price.toFixed(2) : dash}</Row>
            <Row label="Cost per use">{costPerUse !== null ? costPerUse.toFixed(2) : <span className="text-muted">Needs a price and some use</span>}</Row>
          </dl>
        </Card>
      </div>

      <Card className="p-5 sm:p-6">
        <h2 className="font-display text-lg font-bold">In your routines</h2>
        {product.routineItems.length ? (
          <ul className="mt-3 divide-y divide-line">
            {product.routineItems.map((ri) => (
              <li key={ri.id} className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                <Link href={`/routines/${ri.routineId}/edit`} className="font-bold hover:underline">
                  {ri.routine.name}
                </Link>
                <span className="text-sm text-muted sm:text-right">
                  {PERIOD_LABELS[ri.routine.period]}, step {ri.displayOrder}
                  {ri.instructions ? ` – ${ri.instructions}` : ""}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-muted">Not part of any routine yet.</p>
        )}
      </Card>

      {product.notes ? (
        <Card className="p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold">Notes</h2>
          <p className="mt-3 max-w-prose whitespace-pre-line">{product.notes}</p>
        </Card>
      ) : null}

      <Card className="p-5 sm:p-6">
        <h2 className="font-display text-lg font-bold">Notes over time</h2>
        <p className="mt-0.5 text-sm text-muted">Dated notes help you see how your skin reacted week by week.</p>
        <div className="mt-5">
          <ProductNotes
            productId={product.id}
            today={today}
            notes={product.productNotes.map((n) => ({ id: n.id, date: keyFromDate(n.date), body: n.body }))}
          />
        </div>
      </Card>
    </div>
  );
}
