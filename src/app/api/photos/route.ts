import { NextResponse } from "next/server";
import { PhotoAngle } from "@prisma/client";
import { badRequest, requireUser, resolveDateParam } from "@/lib/api";
import { parseDateKey, toDateKey } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { readImageUpload, savePrivateImage } from "@/lib/uploads";

const ANGLES = Object.values(PhotoAngle);

function serialize(photo: { id: string; date: Date; angle: PhotoAngle; note: string | null; createdAt: Date }) {
  return { id: photo.id, date: toDateKey(photo.date), angle: photo.angle, note: photo.note, url: `/api/photos/${photo.id}/image`, createdAt: photo.createdAt };
}

export async function GET(req: Request) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const date = new URL(req.url).searchParams.get("date");
  const where = { userId: auth.user.id, ...(date && parseDateKey(date) ? { date: parseDateKey(date)! } : {}) };
  const photos = await prisma.progressPhoto.findMany({ where, orderBy: [{ date: "desc" }, { createdAt: "desc" }] });
  return NextResponse.json(photos.map(serialize));
}

export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return badRequest("Upload failed — please try again.");
  }

  const resolved = resolveDateParam(String(form.get("date") ?? ""), auth.user);
  if (resolved.response) return resolved.response;

  const angleRaw = String(form.get("angle") ?? "FRONT");
  const angle = (ANGLES as string[]).includes(angleRaw) ? (angleRaw as PhotoAngle) : PhotoAngle.FRONT;
  const note = String(form.get("note") ?? "").trim().slice(0, 1000) || null;

  const image = await readImageUpload(form.get("file"));
  if (!image.ok) return badRequest(image.error);

  const filePath = await savePrivateImage(auth.user.id, image.buffer, image.ext);
  const photo = await prisma.progressPhoto.create({
    data: { userId: auth.user.id, date: parseDateKey(resolved.key)!, angle, note, filePath },
  });

  return NextResponse.json(serialize(photo), { status: 201 });
}
