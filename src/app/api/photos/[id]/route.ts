import { NextResponse } from "next/server";
import { notFound, requireUser } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { deletePrivateImage } from "@/lib/uploads";

export async function DELETE(_: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const { id } = await context.params;
  const photo = await prisma.progressPhoto.findFirst({ where: { id, userId: auth.user.id } });
  if (!photo) return notFound("Photo not found");

  await prisma.progressPhoto.delete({ where: { id: photo.id } });
  await deletePrivateImage(photo.filePath);
  return NextResponse.json({ ok: true });
}
