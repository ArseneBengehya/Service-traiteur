import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { requireAuth } from "@/lib/auth";
import { handleApiError, HttpError, ok } from "@/lib/http";

export const runtime = "nodejs";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 Mo
export const UPLOAD_ROOT_DIR = path.join(process.cwd(), "storage", "uploads");

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

function detectImageExtension(buffer: Buffer): string | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return ".jpg";
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return ".png";
  }
  // GIF: GIF87a / GIF89a
  const header6 = buffer.subarray(0, 6).toString("ascii");
  if (header6 === "GIF87a" || header6 === "GIF89a") {
    return ".gif";
  }
  // WEBP: RIFF....WEBP
  const riff = buffer.subarray(0, 4).toString("ascii");
  const webp = buffer.subarray(8, 12).toString("ascii");
  if (riff === "RIFF" && webp === "WEBP") {
    return ".webp";
  }
  return null;
}

export async function POST(request: Request) {
  try {
    const session = await requireAuth();
    const formData = await request.formData();
    const file = formData.get("file");
    const purpose = String(formData.get("purpose") ?? "plat");

    if (purpose !== "avatar" && session.role !== "ADMIN" && session.role !== "SUPER_ADMIN") {
      throw new HttpError(
        403,
        "Seuls les administrateurs peuvent téléverser des images de catalogue.",
      );
    }

    if (!(file instanceof File)) {
      throw new HttpError(400, "Aucun fichier image reçu.");
    }

    if (file.size <= 0) {
      throw new HttpError(400, "Le fichier sélectionné est vide.");
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      throw new HttpError(400, "L'image dépasse la taille maximale autorisée (5 Mo).");
    }

    const declaredExt = ALLOWED_TYPES[file.type];
    if (!declaredExt) {
      throw new HttpError(
        400,
        "Format non pris en charge. Utilisez JPG, PNG, WebP ou GIF.",
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const detectedExt = detectImageExtension(buffer);
    if (!detectedExt) {
      throw new HttpError(
        400,
        "Le contenu du fichier ne correspond pas à une image valide.",
      );
    }

    await mkdir(UPLOAD_ROOT_DIR, { recursive: true });
    const prefix = purpose === "avatar" ? "avatar" : "dish";
    const filename = `${prefix}-${crypto.randomUUID()}${detectedExt}`;
    const targetPath = path.join(UPLOAD_ROOT_DIR, filename);

    await writeFile(targetPath, buffer);

    return ok({ url: `/api/uploads/${filename}`, filename }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
