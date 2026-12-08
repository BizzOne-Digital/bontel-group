import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/session";
import { AdminSidebar } from "@/components/admin/AdminSidebar";

export const metadata: Metadata = { title: { default: "Admin", template: "%s | Admin" }, robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#f1f4f9]">
      <Suspense fallback={<div className="fixed inset-y-0 left-0 hidden w-64 bg-navy-950 lg:block" />}>
        <AdminChrome />
      </Suspense>
      <main className="lg:pl-64">
        <div className="mx-auto max-w-[1400px] p-4 sm:p-6 lg:p-8">
          <Suspense fallback={<div className="skeleton h-96 w-full rounded-2xl" />}>
            <Gate>{children}</Gate>
          </Suspense>
        </div>
      </main>
    </div>
  );
}

async function AdminChrome() {
  const admin = await requireAdmin();
  return <AdminSidebar name={admin.name} />;
}

/** Every admin page is gated server-side (and every admin action re-checks independently). */
async function Gate({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <>{children}</>;
}
