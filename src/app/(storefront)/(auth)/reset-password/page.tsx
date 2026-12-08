import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ResetForm } from "@/components/account/AuthForms";
import { AuthCard } from "../AuthCard";

export const metadata: Metadata = { title: "Choose a New Password", robots: { index: false } };

export default function ResetPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <AuthCard title="Choose a new password">
      <Suspense fallback={<div className="skeleton h-40 w-full" />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function Form({ searchParams }: { searchParams: PageProps<"/reset-password">["searchParams"] }) {
  const { token } = await searchParams;
  if (typeof token !== "string" || token.length < 20) {
    return <p className="text-muted">This link is invalid. <Link href="/forgot-password" className="text-brand underline">Request a new one</Link>.</p>;
  }
  return <ResetForm token={token} />;
}
