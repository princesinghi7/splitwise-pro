import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-md bg-paper receipt-edge rounded-b-sm shadow-2xl px-8 py-10 text-center">
        <div className="font-mono text-xs uppercase tracking-widest text-charcoal/50">Error 404</div>
        <h1 className="font-display font-bold text-2xl text-charcoal mt-2">Page not found</h1>
        <p className="text-charcoal/60 text-sm mt-2">That page doesn&apos;t exist or has moved.</p>
        <Link href="/dashboard" className="inline-block mt-6 bg-ink text-paper font-medium px-5 py-2.5 rounded-sm hover:bg-ink-light transition-colors">
          Go to dashboard
        </Link>
      </div>
    </main>
  );
}
