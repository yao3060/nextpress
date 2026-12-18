import { readFile } from "node:fs/promises";
import path from "node:path";
import { connection } from "next/server";
import { NextResponse } from "next/server";

const TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  gif: "image/gif",
  webp: "image/webp",
};

export async function GET(_request: Request, context: RouteContext<"/media/[...path]">) {
  await connection();
  const { path: segments } = await context.params;
  if (!segments?.length) return new NextResponse(null, { status: 404 });
  const uploads = path.resolve(process.cwd(), "uploads");
  const target = path.resolve(uploads, ...segments);
  const relative = path.relative(uploads, target);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    return new NextResponse(null, { status: 404 });
  }
  const type = TYPES[path.extname(target).slice(1).toLowerCase()];
  if (!type) return new NextResponse(null, { status: 404 });
  try {
    const data = await readFile(target);
    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Content-Type": type,
        "Content-Length": String(data.byteLength),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch {
    return new NextResponse(null, { status: 404 });
  }
}
