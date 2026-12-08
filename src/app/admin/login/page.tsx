import type { Metadata } from "next";
import { LogoMark } from "@/components/shared/Logo";
import { LoginForm } from "@/components/account/AuthForms";

export const metadata: Metadata = { title: "Admin Login", robots: { index: false, follow: false } };

export default function AdminLoginPage() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-navy-950 p-4">
      <div aria-hidden="true" className="absolute -right-20 top-0 h-full w-72 -skew-x-[28deg] bg-brand-gradient opacity-80" />
      <div className="relative w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
        <LogoMark className="h-12 w-12" />
        <h1 className="mt-4 text-2xl font-extrabold">Admin Portal</h1>
        <p className="mt-1 text-sm text-muted">FindYourParts by Bontel Group</p>
        <div className="mt-6"><LoginForm admin /></div>
      </div>
    </div>
  );
}
