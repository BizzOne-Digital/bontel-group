import Link from "next/link";
import { AdminHeader, Empty, Panel } from "@/components/admin/ui";
import { MessageActions } from "@/components/admin/MessagesAndMedia";
import { listMessages } from "@/services/admin";

export const metadata = { title: "Contact Messages" };

export default async function MessagesPage({ searchParams }: PageProps<"/admin/messages">) {
  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : "";
  const items = await listMessages(status);
  const tab = (v: string, l: string) => <Link href={`/admin/messages${v ? `?status=${v}` : ""}`} className={`rounded-full px-4 py-2 text-sm font-semibold ${status === v ? "bg-brand text-white" : "bg-white"}`}>{l}</Link>;
  return (
    <>
      <AdminHeader title="Contact Messages" description="Inquiries submitted through the contact form." />
      <div className="mb-4 flex gap-2">{tab("", "Inbox")}{tab("new", "New")}{tab("archived", "Archived")}</div>
      {items.length === 0 ? <Empty>No messages.</Empty> : (
        <div className="space-y-4">
          {items.map((m) => (
            <Panel key={m._id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-bold">{m.subject} {m.status === "new" && <span className="ml-2 rounded-full bg-brand px-2 py-0.5 text-xs text-white">New</span>}</p>
                  <p className="text-sm text-muted">{m.name} · <a className="text-brand" href={`mailto:${m.email}`}>{m.email}</a>{m.phone ? ` · ${m.phone}` : ""} · {new Date(m.createdAt).toLocaleString("en-CA")}</p>
                  {m.partNumber && <p className="mt-1 text-sm">Part #: <strong>{m.partNumber}</strong></p>}
                </div>
                <MessageActions id={m._id} email={m.email} subject={m.subject} />
              </div>
              <p className="mt-3 whitespace-pre-line text-[15px]">{m.message}</p>
            </Panel>
          ))}
        </div>
      )}
    </>
  );
}
