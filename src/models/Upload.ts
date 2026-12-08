import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const StoredUploadSchema = new Schema(
  {
    folder: { type: String, required: true, enum: ["products", "gallery", "pages", "misc"] },
    filename: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    width: Number,
    height: Number,
    data: { type: Buffer, required: true, select: false },
    uploadedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);
StoredUploadSchema.index({ folder: 1, filename: 1 }, { unique: true });

export type StoredUploadDoc = InferSchemaType<typeof StoredUploadSchema>;
export const StoredUpload: Model<StoredUploadDoc> =
  (models.StoredUpload as Model<StoredUploadDoc>) || model<StoredUploadDoc>("StoredUpload", StoredUploadSchema);

const UploadSessionSchema = new Schema(
  {
    uploadId: { type: String, required: true, unique: true },
    admin: { type: Schema.Types.ObjectId, ref: "User", required: true },
    folder: { type: String, required: true },
    originalName: String,
    totalChunks: { type: Number, required: true, min: 1, max: 8 },
    totalSize: { type: Number, required: true },
    receivedChunks: [Number],
    receivedBytes: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);
UploadSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export type UploadSessionDoc = InferSchemaType<typeof UploadSessionSchema>;
export const UploadSession: Model<UploadSessionDoc> =
  (models.UploadSession as Model<UploadSessionDoc>) || model<UploadSessionDoc>("UploadSession", UploadSessionSchema);

const UploadChunkSchema = new Schema(
  {
    uploadId: { type: String, required: true },
    index: { type: Number, required: true },
    data: { type: Buffer, required: true },
    size: { type: Number, required: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);
UploadChunkSchema.index({ uploadId: 1, index: 1 }, { unique: true });
UploadChunkSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export type UploadChunkDoc = InferSchemaType<typeof UploadChunkSchema>;
export const UploadChunk: Model<UploadChunkDoc> =
  (models.UploadChunk as Model<UploadChunkDoc>) || model<UploadChunkDoc>("UploadChunk", UploadChunkSchema);
