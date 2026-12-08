import { connectDB } from "@/lib/db/connect";
import { StoredUpload } from "@/models/Upload";
import { isSafeFilename, isUploadFolder, toBuffer } from "@/lib/uploads/validate";


const STREAM_CHUNK = 256 * 1024;

/** GET /api/uploads/[folder]/[filename] — serves an image stored in MongoDB. */
export async function GET(req: Request, ctx: RouteContext<"/api/uploads/[folder]/[filename]">) {
  const { folder, filename } = await ctx.params;
  // Params arrive decoded; reject anything that is not a whitelisted folder + strict random filename.
  if (!isUploadFolder(folder) || !isSafeFilename(filename)) return new Response("Not found", { status: 404 });

  const etag = `"${filename}"`;
  if (req.headers.get("if-none-match") === etag) {
    return new Response(null, { status: 304, headers: { ETag: etag, "Cache-Control": "public, max-age=31536000, immutable" } });
  }

  let doc;
  try {
    await connectDB();
    doc = await StoredUpload.findOne({ folder, filename }).select("+data mimeType size").lean();
  } catch {
    return new Response("Service unavailable", { status: 503 });
  }
  if (!doc?.data) return new Response("Not found", { status: 404 });

  const bytes = toBuffer(doc.data);
  // Stream in small chunks so large images are not limited by buffered response size caps.
  let offset = 0;
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (offset >= bytes.length) return controller.close();
      controller.enqueue(bytes.subarray(offset, offset + STREAM_CHUNK));
      offset += STREAM_CHUNK;
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": doc.mimeType,
      "Content-Length": String(bytes.length),
      ETag: etag,
      // Filenames are random and never reused, so the content at a URL never changes.
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
    },
  });
}
