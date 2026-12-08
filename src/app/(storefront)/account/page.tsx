import type { Metadata } from "next";
import { Suspense } from "react";
import { connectDB } from "@/lib/db/connect";
import { requireCustomer } from "@/lib/auth/session";
import { User } from "@/models/User";
import { AddressForm, ProfileForm, RemoveAddressButton } from "@/components/account/AccountForms";
import { AccountShell } from "./AccountShell";

export const metadata: Metadata = { title: "My Account", robots: { index: false } };

export default function AccountPage() {
  return (
    <AccountShell title="My Account" crumbs={[{ label: "Account" }]}>
      <Suspense fallback={<div className="skeleton h-80 w-full rounded-2xl" />}>
        <AccountContent />
      </Suspense>
    </AccountShell>
  );
}

async function AccountContent() {
  const session = await requireCustomer("/account");
  await connectDB();
  const user = await User.findById(session.id).select("name email phone addresses").lean();
  if (!user) return null;
  return (
    <div className="space-y-6">
      <section className="card p-6">
        <h2 className="text-xl font-extrabold">Account Information</h2>
        <p className="mt-1 text-sm text-muted">Signed in as {user.email}</p>
        <div className="mt-5 max-w-md"><ProfileForm name={user.name} phone={user.phone ?? undefined} /></div>
      </section>
      <section className="card p-6">
        <h2 className="text-xl font-extrabold">Shipping Addresses</h2>
        {user.addresses.length > 0 && (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {user.addresses.map((a) => (
              <li key={String(a._id)} className="flex justify-between gap-3 rounded-xl border border-line p-4 text-[15px]">
                <address className="not-italic">
                  <strong>{a.fullName}</strong> {a.isDefault && <span className="ml-1 rounded bg-brand/10 px-1.5 text-xs font-bold text-brand">Default</span>}
                  <br />{a.line1}{a.line2 ? `, ${a.line2}` : ""}<br />{a.city}, {a.province} {a.postalCode}
                </address>
                <RemoveAddressButton id={String(a._id)} />
              </li>
            ))}
          </ul>
        )}
        <div className="mt-6 border-t border-line pt-6"><AddressForm /></div>
      </section>
    </div>
  );
}
