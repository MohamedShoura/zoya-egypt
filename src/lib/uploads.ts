import "server-only";
import path from "node:path";
/** Uploaded photos live outside the build output. On hosts with a temporary disk, point UPLOAD_DIR at a persistent volume. */
export const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || ".data/uploads");
export const UPLOAD_URL = "/media/u/";
/** Turns a public photo path into a file on disk, or null for anything outside the two allowed folders. */
export function mediaFile(src: string) {
  if (src.startsWith(UPLOAD_URL)) { const n = src.slice(UPLOAD_URL.length); return /^[\w-]+\.jpg$/.test(n) ? path.join(UPLOAD_DIR, n) : null; }
  return /^\/media\/[\w-]+\.jpg$/.test(src) ? path.join(process.cwd(), "public", src) : null;
}
