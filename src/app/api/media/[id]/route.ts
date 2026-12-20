import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { mediaUpdateSchema } from "@/lib/validators/daily";
import { isDateKey, keyToDate, todayKey } from "@/lib/dates";

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;
  const { id } = await context.params;

  const existing = await prisma.progressMedia.findFirst({ where: { id, userId: auth.user.id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const parsed = mediaUpdateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid update" }, { status: 400 });
  }
  const { date, caption, area } = parsed.data;
  if (date && (!isDateKey(date) || date > todayKey(auth.user.timezone))) {
    return NextResponse.json({ error: "Pick a date that isn't in the future" }, { status: 400 });
  }

  const updated = await prisma.progressMedia.update({
    where: { id },
    data: {
      ...(date ? { date: keyToDate(date) } : {}),
      ...(caption !== undefined ? { caption: caption?.trim() || null } : {}),
      ...(area !== undefined ? { area } : {}),
    },
  });
  return NextResponse.json(updated);
}

export async function DELETE(_: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;
  const { id } = await context.params;

  const existing = await prisma.progressMedia.findFirst({ where: { id, userId: auth.user.id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.progressMedia.delete({ where: { id } });

  // Remove the file too, if nothing else points at it.
  const stillUsed =
    (await prisma.progressMedia.count({ where: { url: existing.url } })) +
    (await prisma.product.count({ where: { imageUrl: existing.url } }));
  if (!stillUsed && existing.url.startsWith("/uploads/")) {
    await fs.unlink(path.join(process.cwd(), "public", existing.url)).catch(() => {});
  }

  return NextResponse.json({ ok: true });
}
