import { NextResponse } from "next/server";
import { requireUser } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { mediaSchema } from "@/lib/validators/daily";
import { isDateKey, keyToDate, todayKey } from "@/lib/dates";

/** List media, optionally within ?from=yyyy-MM-dd&to=yyyy-MM-dd */
export async function GET(req: Request) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const media = await prisma.progressMedia.findMany({
    where: {
      userId: auth.user.id,
      date: {
        ...(from && isDateKey(from) ? { gte: keyToDate(from) } : {}),
        ...(to && isDateKey(to) ? { lte: keyToDate(to) } : {}),
      },
    },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
  });
  return NextResponse.json(media);
}

export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const parsed = mediaSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid media" }, { status: 400 });
  }
  if (!isDateKey(parsed.data.date)) return NextResponse.json({ error: "Pick a valid date" }, { status: 400 });
  if (parsed.data.date > todayKey(auth.user.timezone)) {
    return NextResponse.json({ error: "The date can't be in the future" }, { status: 400 });
  }

  const media = await prisma.progressMedia.create({
    data: {
      userId: auth.user.id,
      date: keyToDate(parsed.data.date),
      kind: parsed.data.kind,
      url: parsed.data.url,
      caption: parsed.data.caption?.trim() || null,
      area: parsed.data.area ?? null,
    },
  });
  return NextResponse.json(media, { status: 201 });
}
