import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { z } from "zod";
import { connectDB } from "@/lib/db/connect";
import { getAdminOrNull } from "@/lib/auth/session";
import { rateLimit } from "@/lib/auth/rate-limit";
import { audit, isSameOrigin } from "@/lib/security";
import { saveImage } from "@/lib/uploads/store";
import {
  MAX_CHUNKS,
  MAX_CHUNK_BYTES,
  MAX_SINGLE_REQUEST_BYTES,
  MAX_UPLOAD_BYTES,
  isUploadFolder,
  toBuffer,
} from "@/lib/uploads/validate";
import { UploadChunk, UploadSession } from "@/models/Upload";


const err = (error: string, status = 400) => NextResponse.json({ success: false, error }, { status });

const chunkMeta = z.object({
  uploadId: z.string().regex(/^[a-zA-Z0-9-]{16,64}$/),
  chunkIndex: z.coerce.number().int().min(0).max(MAX_CHUNKS - 1),
  totalChunks: z.coerce.number().int().min(1).max(MAX_CHUNKS),
  totalSize: z.coerce.number().int().min(1).max(MAX_UPLOAD_BYTES),
});

/**
 * POST /api/upload — admin-only image upload into MongoDB (StoredUpload).
 * Normal: multipart { file, folder }. Large files: the client sends ~2 MB chunks with
 * { uploadId, chunkIndex, totalChunks, totalSize } and the server reassembles them.
 */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return err("Forbidden", 403);
  const admin = await getAdminOrNull();
  if (!admin) return err("Unauthorized", 401);
  if (!(await rateLimit(`upload:${admin.id}`, 120, 600))) return err("Too many uploads. Please wait a moment.", 429);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return err("Invalid upload request.");
  }
  const folder = form.get("folder");
  const file = form.get("file");
  if (!isUploadFolder(folder)) return err("Invalid upload folder.");
  if (!(file instanceof Blob)) return err("No file received.");

  // ---- Chunked upload ----
  if (form.has("uploadId")) {
    const meta = chunkMeta.safeParse({
      uploadId: form.get("uploadId"),
      chunkIndex: form.get("chunkIndex"),
      totalChunks: form.get("totalChunks"),
      totalSize: form.get("totalSize"),
    });
    if (!meta.success) return err("Invalid chunk metadata.");
    const { uploadId, chunkIndex, totalChunks, totalSize } = meta.data;
    if (chunkIndex >= totalChunks) return err("Chunk index out of range.");
    if (file.size === 0 || file.size > MAX_CHUNK_BYTES) return err("Invalid chunk size.");

    await connectDB();
    const expiresAt = new Date(Date.now() + 30 * 60_000);
    let session = await UploadSession.findOne({ uploadId });
    if (!session) {
      try {
        session = await UploadSession.create({
          uploadId,
          admin: admin.id,
          folder,
          originalName: (file as File).name?.slice(0, 200),
          totalChunks,
          totalSize,
          receivedChunks: [],
          expiresAt,
        });
      } catch {
        session = await UploadSession.findOne({ uploadId });
      }
    }
    if (!session) return err("Upload session could not be created.", 500);
    if (String(session.admin) !== admin.id) return err("This upload belongs to another user.", 403);
    if (session.folder !== folder || session.totalChunks !== totalChunks || session.totalSize !== totalSize) {
      return err("Chunk does not match its upload session.", 409);
    }

    const buf = Buffer.from(await file.arrayBuffer());
    const hash = createHash("sha256").update(buf).digest("hex");
    try {
      await UploadChunk.create({ uploadId, index: chunkIndex, data: buf, size: buf.length, expiresAt });
    } catch (e: unknown) {
      if ((e as { code?: number }).code !== 11000) throw e;
      const existing = await UploadChunk.findOne({ uploadId, index: chunkIndex }).lean();
      const sameHash = existing && createHash("sha256").update(toBuffer(existing.data)).digest("hex") === hash;
      if (!sameHash) return err("A different chunk was already received for this position.", 409);
    }
    const updated = await UploadSession.findOneAndUpdate(
      { uploadId },
      { $addToSet: { receivedChunks: chunkIndex }, expiresAt },
      { returnDocument: "after" }
    ).lean();
    if (!updated) return err("Upload session expired.", 410);

    if (updated.receivedChunks.length < totalChunks) {
      return NextResponse.json({ success: true, complete: false, received: updated.receivedChunks.length, totalChunks });
    }

    // All chunks present: reassemble, verify, store.
    const chunks = await UploadChunk.find({ uploadId }).sort({ index: 1 }).lean();
    const ordered = chunks.map((c) => c.index);
    if (chunks.length !== totalChunks || ordered.some((v, i) => v !== i)) return err("Upload is incomplete.", 409);
    const whole = Buffer.concat(chunks.map((c) => toBuffer(c.data)));
    await UploadChunk.deleteMany({ uploadId });
    await UploadSession.deleteOne({ uploadId });
    if (whole.length !== totalSize) return err("Uploaded size does not match.", 409);

    const saved = await saveImage(whole, folder, admin.id);
    if (!saved.ok) return err(saved.error, 415);
    await audit(admin, "upload.create", "StoredUpload", saved.filename, { folder, size: saved.size, chunked: true });
    return NextResponse.json({ success: true, complete: true, url: saved.url, filename: saved.filename, size: saved.size, folder });
  }

  // ---- Single request upload ----
  if (file.size > MAX_SINGLE_REQUEST_BYTES) return err("File too large for a single request; use chunked upload.", 413);
  const buf = Buffer.from(await file.arrayBuffer());
  const saved = await saveImage(buf, folder, admin.id, file.type || undefined);
  if (!saved.ok) return err(saved.error, 415);
  await audit(admin, "upload.create", "StoredUpload", saved.filename, { folder, size: saved.size });
  return NextResponse.json({ success: true, url: saved.url, filename: saved.filename, size: saved.size, folder });
}
