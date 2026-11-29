import { readMedia } from "@/lib/appearance-store";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ name: string }> }) {
  const { name } = await context.params;
  const media = await readMedia(name);
  if (!media) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(media.buf), {
    headers: { "Content-Type": media.mime, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" }
  });
}
