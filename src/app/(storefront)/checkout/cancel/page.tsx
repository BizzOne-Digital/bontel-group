import type { Metadata } from "next";
import { Suspense } from "react";
import { CancelClient } from "./CancelClient";

export const metadata: Metadata = { title: "Payment Cancelled", robots: { index: false } };

export default function CancelPage({ searchParams }: PageProps<"/checkout/cancel">) {
  return (
    <div className="container-x section-y">
      <Suspense fallback={null}>
        <Inner searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Inner({ searchParams }: { searchParams: PageProps<"/checkout/cancel">["searchParams"] }) {
  const { order, t } = await searchParams;
  return <CancelClient orderId={typeof order === "string" ? order : ""} token={typeof t === "string" ? t : ""} />;
}
