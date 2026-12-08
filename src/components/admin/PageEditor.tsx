"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { savePage } from "@/app/admin/(panel)/content-actions";
import { ImageUploader } from "./ImageUploader";
import { RichTextEditor } from "./RichTextEditor";
import { Panel } from "./ui";

interface PageValue {
  title: string;
  intro: string;
  body: string;
  bannerImage: string;
  status: "draft" | "published";
  seoTitle: string;
  seoDescription: string;
}

export function PageEditor({ slug, initial, legal }: { slug: string; initial: PageValue; legal?: boolean }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [pending, start] = useTransition();
  const save = (status?: "draft" | "published") =>
    start(async () => {
      const next = status ? { ...v, status } : v;
      if (status === "published" && legal && !confirm("Publish this policy? Only publish text the business has approved.")) return;
      const r = await savePage(slug, next);
      if (r.ok) {
        setV(next);
        toast.success(r.message);
        router.refresh();
      } else toast.error(r.error);
    });
  return (
    <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
      <Panel>
        <div className="space-y-4">
          <div><label className="label" htmlFor="pt">Title</label><input id="pt" className="input" value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} /></div>
          <div><label className="label" htmlFor="pi">Intro (shown in the banner)</label><textarea id="pi" rows={2} className="input py-2" value={v.intro} onChange={(e) => setV({ ...v, intro: e.target.value })} /></div>
          <RichTextEditor label="Page content" value={v.body} onChange={(body) => setV((cur) => ({ ...cur, body }))} />
        </div>
      </Panel>
      <div className="space-y-6">
        <Panel title="Publishing">
          <p className="mb-4 text-sm">Status: <strong className={v.status === "published" ? "text-success" : "text-amber-600"}>{v.status === "published" ? "Published" : "Draft — not public"}</strong></p>
          {legal && <p className="mb-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">Legal/policy page: keep as draft until the client has approved the final text.</p>}
          <div className="flex flex-wrap gap-2">
            <button disabled={pending} onClick={() => save("draft")} className="btn-outline">{pending && <Loader2 className="h-4 w-4 animate-spin" />} Save draft</button>
            <button disabled={pending} onClick={() => save("published")} className="btn-primary">Publish</button>
          </div>
        </Panel>
        <Panel title="Banner image (1920×650)">
          <ImageUploader label="Banner" folder="pages" value={v.bannerImage} onChange={(bannerImage) => setV({ ...v, bannerImage })} />
        </Panel>
        <Panel title="SEO">
          <div className="space-y-3">
            <div><label className="label" htmlFor="ps">SEO title</label><input id="ps" className="input" value={v.seoTitle} onChange={(e) => setV({ ...v, seoTitle: e.target.value })} /></div>
            <div><label className="label" htmlFor="pd">SEO description</label><textarea id="pd" rows={3} className="input py-2" value={v.seoDescription} onChange={(e) => setV({ ...v, seoDescription: e.target.value })} /></div>
          </div>
        </Panel>
      </div>
    </div>
  );
}
