"use server";

import sharp from "sharp";
import { adminAction } from "@/lib/admin";
import { randomToken } from "@/lib/crypto";
import { env, isProd } from "@/lib/env";

const MAX_BYTES = 5 * 1024 * 1024;

/**
 * Admin image upload. Every image is decoded and re-encoded to WebP by sharp,
 * which strips metadata and neutralises polyglot / script-carrying files.
 * SVG is intentionally not accepted.
 */
export async function uploadImage(fd: FormData): Promise<{ ok: boolean; url?: string; error?: string }> {
  let url: string | undefined;
  const res = await adminAction({ role: "owner" }, async () => {
    const file = fd.get("file");
    if (!(file instanceof File) || file.size === 0) return { ok: false, error: "No file received." };
    if (file.size > MAX_BYTES) return { ok: false, error: "Images must be 5 MB or smaller." };

    let out: Buffer;
    try {
      out = await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 40_000_000, animated: false })
        .rotate()
        .resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer();
    } catch {
      return { ok: false, error: "That file isn't a supported image (PNG, JPG, WebP, AVIF)." };
    }

    const name = `uploads/${randomToken(12)}.webp`;
    if (env().BLOB_READ_WRITE_TOKEN) {
      const { put } = await import("@vercel/blob");
      const blob = await put(name, out, { access: "public", contentType: "image/webp", addRandomSuffix: false });
      url = blob.url;
    } else if (!isProd()) {
      const fs = await import("node:fs/promises");
      await fs.mkdir("public/uploads", { recursive: true });
      await fs.writeFile(`public/${name}`, out);
      url = `/${name}`;
    } else {
      return { ok: false, error: "Image storage isn't configured. Connect Vercel Blob or paste an image URL." };
    }
    return { ok: true };
  });
  return res?.ok ? { ok: true, url } : { ok: false, error: res?.error ?? "Upload failed" };
}
