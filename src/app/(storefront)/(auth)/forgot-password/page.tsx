import type { Metadata } from "next";
import { ForgotForm } from "@/components/account/AuthForms";
import { AuthCard } from "../AuthCard";

export const metadata: Metadata = { title: "Forgot Password", robots: { index: false } };

export default function ForgotPage() {
  return (
    <AuthCard title="Reset your password" subtitle="Enter your email and we'll send you a secure reset link.">
      <ForgotForm />
    </AuthCard>
  );
}
