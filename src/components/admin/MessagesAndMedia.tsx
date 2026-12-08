"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Archive, Copy, MailOpen, Trash2 } from "lucide-react";
import { deleteMedia, setMessageStatus } from "@/app/admin/(panel)/content-actions";
import { SmartImage } from "@/components/shared/SmartImage";
import { ImageUploader } from "./ImageUploader";

export function MessageActions({ id, email, subject }: { id: string; email: string; subject: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (s: "read" | "archived" | "delete") =>
    start(async () => {
      const r = await setMessageStatus(id, s);
      if (r.ok) router.refresh();
      else toast.error(r.error);
    });
  return (
    <div className="flex flex-wrap gap-2">
      <a href={`mailto:${email}?subject=${encodeURIComponent(`Re: ${subject}`)}`} onClick={() => run("read")} className="btn-primary min-h-9 px-3 text-sm">Reply</a>
      <button disabled={pending} onClick={() => run("read")} className="btn-outline min-h-9 px-3 text-sm"><MailOpen className="h-4 w-4" /> Mark read</button>
      <button disabled={pending} onClick={() => run("archived")} className="btn-outline min-h-9 px-3 text-sm"><Archive className="h-4 w-4" /> Archive</button>
      <button disabled={pending} onClick={() => confirm("Delete this message permanently?") && run("delete")} className="btn-outline min-h-9 px-3 text-sm text-danger"><Trash2 className="h-4 w-4" /></button>
    </div>
  );
}

export function MediaGrid({ items }: { items: { _id: string; folder: string; filename: string; size: number; width?: number; height?: number }[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4 xl:grid-cols-6">
      {items.map((m) => {
        const url = `/api/uploads/${m.folder}/${m.filename}`;
        return (
          <li key={m._id} className="overflow-hidden rounded-xl border border-line bg-white">
            <div className="relative aspect-square bg-surface"><SmartImage src={url} alt="" fill sizes="200px" className="object-contain p-1" /></div>
            <div className="space-y-1 p-2 text-xs">
              <p className="truncate font-mono text-muted">{m.folder}/{m.filename.slice(0, 10)}…</p>
              <p className="text-muted">{(m.size / 1024).toFixed(0)} KB{m.width ? ` · ${m.width}×${m.height}` : ""}</p>
              <div className="flex gap-1">
                <button onClick={() => { void navigator.clipboard.writeText(url); toast.success("URL copied"); }} className="flex h-8 flex-1 items-center justify-center gap-1 rounded bg-surface hover:text-brand"><Copy className="h-3.5 w-3.5" /> URL</button>
                <button
                  disabled={pending}
                  onClick={() => confirm("Delete this image? Images still used on the site cannot be deleted.") && start(async () => {
                    const r = await deleteMedia(url);
                    if (r.ok) { toast.success(r.message); router.refresh(); } else toast.error(r.error);
                  })}
                  className="flex h-8 w-8 items-center justify-center rounded bg-surface text-danger hover:bg-red-50"
                  aria-label="Delete image"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function MediaUpload() {
  const router = useRouter();
  return (
    <div className="max-w-sm">
      <ImageUploader label="Upload to library (misc)" folder="misc" value="" onChange={(u) => { if (u) router.refresh(); }} />
    </div>
  );
}
