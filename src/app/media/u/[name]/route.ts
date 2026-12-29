import { readFile } from "node:fs/promises";
import { mediaFile, UPLOAD_URL } from "@/lib/uploads";
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const f = mediaFile(UPLOAD_URL + (await params).name);
  try { if (f) return new Response(new Uint8Array(await readFile(f)), { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=31536000, immutable" } }); } catch {}
  return new Response("Not found", { status: 404 });
}
