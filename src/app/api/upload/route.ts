import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { badRequest, requireUser } from "@/lib/api";
import { readImageUpload } from "@/lib/uploads";

const uploadDir = path.join(process.cwd(), "public", "uploads");

/** Product images (public). For private progress photos see /api/photos. */
export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth.user) return auth.response;

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return badRequest("Upload failed — please try again.");
  }

  const image = await readImageUpload(formData.get("file"));
  if (!image.ok) return badRequest(image.error);

  await fs.mkdir(uploadDir, { recursive: true });
  const fileName = `${crypto.randomUUID()}.${image.ext}`;
  await fs.writeFile(path.join(uploadDir, fileName), image.buffer);

  return NextResponse.json({ url: `/uploads/${fileName}` }, { status: 201 });
}
