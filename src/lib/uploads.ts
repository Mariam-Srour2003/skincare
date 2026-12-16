import { promises as fs } from "node:fs";
import path from "node:path";

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

const SIGNATURES: Array<{ ext: string; mime: string; test: (b: Buffer) => boolean }> = [
  { ext: "jpg", mime: "image/jpeg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { ext: "png", mime: "image/png", test: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { ext: "webp", mime: "image/webp", test: (b) => b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP" },
  { ext: "gif", mime: "image/gif", test: (b) => b.subarray(0, 4).toString("ascii") === "GIF8" },
];

export const MIME_BY_EXT: Record<string, string> = Object.fromEntries(SIGNATURES.map((s) => [s.ext, s.mime]));

export type ImageCheck = { ok: true; buffer: Buffer; ext: string } | { ok: false; error: string };

/**
 * Validates an uploaded image by its actual bytes (not the browser-supplied type or name),
 * so a renamed HTML/SVG file can never be stored and served as an "image".
 */
export async function readImageUpload(file: unknown): Promise<ImageCheck> {
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Choose an image to upload." };
  if (file.size > MAX_IMAGE_BYTES) return { ok: false, error: "That image is too large (max 8 MB)." };

  const buffer = Buffer.from(await file.arrayBuffer());
  const match = SIGNATURES.find((s) => s.test(buffer));
  if (!match) {
    const isHeic = buffer.subarray(4, 12).toString("ascii").startsWith("ftyphei") || buffer.subarray(4, 12).toString("ascii").startsWith("ftypmif");
    return {
      ok: false,
      error: isHeic
        ? "HEIC photos aren't supported by most browsers. On iPhone, set Camera → Formats → Most Compatible, or share the photo as JPEG."
        : "Only JPEG, PNG, WebP or GIF images are supported.",
    };
  }
  return { ok: true, buffer, ext: match.ext };
}

/** Private storage for progress photos — outside /public, served only through an authenticated route. */
export const PRIVATE_STORAGE_DIR = path.join(process.cwd(), "storage", "photos");

export async function savePrivateImage(userId: string, buffer: Buffer, ext: string) {
  const dir = path.join(PRIVATE_STORAGE_DIR, userId);
  await fs.mkdir(dir, { recursive: true });
  const relative = `${userId}/${crypto.randomUUID()}.${ext}`;
  await fs.writeFile(path.join(PRIVATE_STORAGE_DIR, relative), buffer);
  return relative;
}

/** Resolves a stored relative path, refusing anything that escapes the storage dir. */
export function resolvePrivatePath(relative: string) {
  const abs = path.resolve(PRIVATE_STORAGE_DIR, relative);
  if (!abs.startsWith(PRIVATE_STORAGE_DIR + path.sep)) throw new Error("Invalid path");
  return abs;
}

export async function deletePrivateImage(relative: string) {
  try {
    await fs.unlink(resolvePrivatePath(relative));
  } catch {
    // already gone — nothing to do
  }
}
