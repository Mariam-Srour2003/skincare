import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { notFound, requireUser } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { MIME_BY_EXT, resolvePrivatePath } from "@/lib/uploads";

/** Streams a progress photo to its owner only. */
export async function GET(_: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const { id } = await context.params;
  const photo = await prisma.progressPhoto.findFirst({ where: { id, userId: auth.user.id } });
  if (!photo) return notFound("Photo not found");

  try {
    const data = await fs.readFile(resolvePrivatePath(photo.filePath));
    const ext = path.extname(photo.filePath).slice(1);
    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Content-Type": MIME_BY_EXT[ext] ?? "application/octet-stream",
        "Cache-Control": "private, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return notFound("Photo file is missing");
  }
}
