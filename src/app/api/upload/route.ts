import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/api";

// Extension comes from the MIME type, never from the user's file name.
// SVG is deliberately excluded because it can carry scripts.
const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpeg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/heic": "heic",
  "image/heif": "heif",
  "image/avif": "avif",
};

const VIDEO_TYPES: Record<string, string> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
};

const MAX_IMAGE = 10 * 1024 * 1024;
const MAX_VIDEO = 60 * 1024 * 1024;

const uploadDir = path.join(process.cwd(), "public", "uploads");

export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  const formData = await req.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  const isVideo = file.type in VIDEO_TYPES;
  const ext = IMAGE_TYPES[file.type] ?? VIDEO_TYPES[file.type];
  if (!ext) {
    return NextResponse.json(
      { error: "Use a photo (JPG, PNG, WebP, HEIC) or a short video (MP4, MOV, WebM)" },
      { status: 400 },
    );
  }

  if (file.size > (isVideo ? MAX_VIDEO : MAX_IMAGE)) {
    return NextResponse.json(
      { error: isVideo ? "Videos can be up to 60 MB. Try a shorter clip." : "Photos can be up to 10 MB" },
      { status: 400 },
    );
  }

  await fs.mkdir(uploadDir, { recursive: true });

  const fileName = `${crypto.randomUUID()}.${ext}`;
  await fs.writeFile(path.join(uploadDir, fileName), Buffer.from(await file.arrayBuffer()));

  return NextResponse.json({ url: `/uploads/${fileName}`, kind: isVideo ? "VIDEO" : "PHOTO" }, { status: 201 });
}
