import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/api";

// Extension comes from the MIME type, never from the user's file name.
// SVG is deliberately excluded because it can carry scripts.
const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpeg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/heic": "heic",
  "image/heif": "heif",
  "image/avif": "avif",
};

const uploadDir = path.join(process.cwd(), "public", "uploads");

export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const formData = await req.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  const ext = ALLOWED_TYPES[file.type];
  if (!ext) {
    return NextResponse.json({ error: "Use a JPG, PNG, WebP, GIF or HEIC image" }, { status: 400 });
  }

  if (file.size > 5 * 1024 * 1024) {
    return NextResponse.json({ error: "Image must be <= 5MB" }, { status: 400 });
  }

  await fs.mkdir(uploadDir, { recursive: true });

  const fileName = `${crypto.randomUUID()}.${ext}`;
  const absPath = path.join(uploadDir, fileName);

  const arrayBuffer = await file.arrayBuffer();
  await fs.writeFile(absPath, Buffer.from(arrayBuffer));

  return NextResponse.json({ url: `/uploads/${fileName}` }, { status: 201 });
}
