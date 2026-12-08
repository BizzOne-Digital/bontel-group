import { Suspense } from "react";
import { LogoMark } from "@/components/shared/Logo";

export function AuthCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="relative overflow-hidden bg-surface">
      <div aria-hidden="true" className="absolute -right-20 top-0 hidden h-full w-72 -skew-x-[28deg] bg-navy-950 lg:block" />
      <div aria-hidden="true" className="absolute right-56 top-0 hidden h-full w-5 -skew-x-[28deg] bg-brand-gradient lg:block" />
      <div className="container-x relative flex min-h-[70vh] items-center justify-center py-14">
        <div className="card w-full max-w-md p-7 sm:p-9">
          <LogoMark className="h-12 w-12" />
          <h1 className="mt-4 text-2xl font-extrabold sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-1.5 text-muted">{subtitle}</p>}
          <div className="mt-6"><Suspense fallback={<div className="h-48 animate-pulse rounded-lg bg-surface" />}>{children}</Suspense></div>
        </div>
      </div>
    </div>
  );
}
