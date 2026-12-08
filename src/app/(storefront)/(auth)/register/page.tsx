import type { Metadata } from "next";
import { Suspense } from "react";
import { RegisterForm } from "@/components/account/AuthForms";
import { AuthCard } from "../AuthCard";

export const metadata: Metadata = { title: "Create Account", robots: { index: false } };

export default function RegisterPage({ searchParams }: PageProps<"/register">) {
  return (
    <AuthCard title="Create your account" subtitle="Track orders and check out faster.">
      <Suspense fallback={<div className="skeleton h-64 w-full" />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function Form({ searchParams }: { searchParams: PageProps<"/register">["searchParams"] }) {
  const sp = await searchParams;
  return <RegisterForm next={typeof sp.next === "string" ? sp.next : undefined} />;
}
