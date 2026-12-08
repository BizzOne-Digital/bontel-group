import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
      <p className="font-display text-7xl font-black italic text-brand">404</p>
      <h1 className="mt-2 text-2xl font-extrabold">Page not found</h1>
      <Link href="/" className="btn-primary mt-6">Go to homepage</Link>
    </div>
  );
}
