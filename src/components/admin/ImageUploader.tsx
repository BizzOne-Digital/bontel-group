"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, RefreshCw, Trash2, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { SmartImage } from "@/components/shared/SmartImage";
import { cn } from "@/utils";

const MAX = 8 * 1024 * 1024;
const SINGLE_MAX = 3.5 * 1024 * 1024;
const CHUNK = 2 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

type Folder = "products" | "gallery" | "pages" | "misc";

function post(form: FormData, onProgress: (loaded: number) => void): Promise<{ success: boolean; url?: string; error?: string; complete?: boolean }> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/upload");
    xhr.upload.onprogress = (e) => onProgress(e.loaded);
    xhr.onload = () => {
      try {
        resolve(JSON.parse(xhr.responseText));
      } catch {
        resolve({ success: false, error: `Upload failed (${xhr.status})` });
      }
    };
    xhr.onerror = () => resolve({ success: false, error: "Network error during upload" });
    xhr.send(form);
  });
}

/** Upload one file, switching to ~2 MB chunks for larger files (Vercel body-size safe). */
async function uploadFile(file: File, folder: Folder, onProgress: (pct: number) => void): Promise<string> {
  if (!TYPES.includes(file.type)) throw new Error("Use a JPEG, PNG, WebP, GIF or AVIF image.");
  if (file.size > MAX) throw new Error("Images must be 8 MB or smaller.");
  if (file.size <= SINGLE_MAX) {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", folder);
    const res = await post(fd, (l) => onProgress(Math.min(99, Math.round((l / file.size) * 100))));
    if (!res.success || !res.url) throw new Error(res.error || "Upload failed");
    return res.url;
  }
  const uploadId = crypto.randomUUID();
  const total = Math.ceil(file.size / CHUNK);
  let sent = 0;
  for (let i = 0; i < total; i++) {
    const blob = file.slice(i * CHUNK, Math.min(file.size, (i + 1) * CHUNK), file.type);
    const fd = new FormData();
    fd.append("file", blob, file.name);
    fd.append("folder", folder);
    fd.append("uploadId", uploadId);
    fd.append("chunkIndex", String(i));
    fd.append("totalChunks", String(total));
    fd.append("totalSize", String(file.size));
    let res = await post(fd, (l) => onProgress(Math.min(99, Math.round(((sent + l) / file.size) * 100))));
    if (!res.success) res = await post(fd, () => {}); // one retry per chunk
    if (!res.success) throw new Error(res.error || "Chunk upload failed");
    sent += blob.size;
    if (res.complete && res.url) return res.url;
  }
  throw new Error("Upload did not complete");
}

interface SingleProps {
  value?: string;
  onChange: (url: string) => void;
  folder: Folder;
  label?: string;
  aspect?: string;
  disabled?: boolean;
}

export function ImageUploader({ value, onChange, folder, label = "Image", aspect = "aspect-video", disabled }: SingleProps) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [drag, setDrag] = useState(false);
  const [info, setInfo] = useState<string>();

  async function handle(file?: File) {
    if (!file) return;
    setBusy(true);
    setProgress(0);
    try {
      const url = await uploadFile(file, folder, setProgress);
      onChange(url);
      setInfo(`${file.name} · ${(file.size / 1024 / 1024).toFixed(2)} MB`);
      toast.success("Image uploaded");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <span className="label">{label}</span>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          if (!busy && !disabled) void handle(e.dataTransfer.files[0]);
        }}
        className={cn(
          "relative overflow-hidden rounded-xl border-2 border-dashed bg-surface transition-colors",
          aspect,
          drag ? "border-brand bg-brand/5" : "border-line"
        )}
      >
        {value ? (
          <SmartImage src={value} alt="" fill sizes="400px" className="object-contain p-2" />
        ) : (
          <button
            type="button"
            disabled={busy || disabled}
            onClick={() => input.current?.click()}
            className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm text-muted hover:text-brand"
          >
            <UploadCloud className="h-8 w-8" />
            <span>Drag & drop or <strong>browse</strong></span>
            <span className="text-xs">JPEG, PNG, WebP, GIF, AVIF · max 8 MB</span>
          </button>
        )}
        {busy && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/85">
            <Loader2 className="h-6 w-6 animate-spin text-brand" />
            <div className="h-2 w-2/3 overflow-hidden rounded-full bg-line">
              <div className="h-full bg-brand transition-all" style={{ width: `${progress}%` }} />
            </div>
            <span className="text-xs font-semibold">{progress}%</span>
          </div>
        )}
      </div>
      <div className="mt-2 flex items-center gap-2">
        {value && (
          <>
            <button type="button" disabled={busy || disabled} onClick={() => input.current?.click()} className="btn-outline min-h-9 px-3 text-sm">
              <RefreshCw className="h-3.5 w-3.5" /> Replace
            </button>
            <button type="button" disabled={busy || disabled} onClick={() => onChange("")} className="btn-outline min-h-9 px-3 text-sm hover:border-danger hover:text-danger">
              <Trash2 className="h-3.5 w-3.5" /> Remove
            </button>
          </>
        )}
        {info && <span className="truncate text-xs text-muted">{info}</span>}
      </div>
      <input
        ref={input}
        type="file"
        accept={TYPES.join(",")}
        className="hidden"
        disabled={busy || disabled}
        onChange={(e) => {
          void handle(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </div>
  );
}

export function MultiImageUploader({
  value,
  onChange,
  folder,
  label = "Gallery images",
  max = 12,
}: {
  value: string[];
  onChange: (urls: string[]) => void;
  folder: Folder;
  label?: string;
  max?: number;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);

  async function handle(files: FileList | null) {
    if (!files?.length) return;
    const list = Array.from(files).slice(0, Math.max(0, max - value.length));
    if (!list.length) return toast.error(`Maximum ${max} images`);
    setBusy(true);
    const added: string[] = [];
    for (const [i, f] of list.entries()) {
      try {
        added.push(await uploadFile(f, folder, (p) => setProgress(Math.round(((i + p / 100) / list.length) * 100))));
      } catch (e) {
        toast.error(`${f.name}: ${e instanceof Error ? e.message : "failed"}`);
      }
    }
    onChange([...value, ...added]);
    if (added.length) toast.success(`${added.length} image(s) uploaded`);
    setBusy(false);
  }

  return (
    <div>
      <span className="label">{label} ({value.length}/{max})</span>
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
        {value.map((url, i) => (
          <li key={url} className="group relative aspect-square overflow-hidden rounded-lg border border-line bg-surface">
            <SmartImage src={url} alt="" fill sizes="160px" className="object-contain p-1" />
            <button
              type="button"
              onClick={() => onChange(value.filter((_, n) => n !== i))}
              className="absolute right-1 top-1 flex h-8 w-8 items-center justify-center rounded-full bg-white text-danger shadow"
              aria-label="Remove image"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
        {value.length < max && (
          <li>
            <button
              type="button"
              disabled={busy}
              onClick={() => input.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void handle(e.dataTransfer.files);
              }}
              className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-line text-xs text-muted hover:border-brand hover:text-brand"
            >
              {busy ? <><Loader2 className="h-5 w-5 animate-spin" />{progress}%</> : <><ImagePlus className="h-6 w-6" />Add images</>}
            </button>
          </li>
        )}
      </ul>
      <input ref={input} type="file" multiple accept={TYPES.join(",")} className="hidden" onChange={(e) => { void handle(e.target.files); e.target.value = ""; }} />
    </div>
  );
}
