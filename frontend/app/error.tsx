"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-md bg-paper receipt-edge rounded-b-sm shadow-2xl px-8 py-10 text-center">
        <h1 className="font-display font-bold text-2xl text-charcoal">Something broke</h1>
        <p className="text-charcoal/60 text-sm mt-2">An unexpected error occurred. Your data is safe.</p>
        <button onClick={reset} className="mt-6 bg-ink text-paper font-medium px-5 py-2.5 rounded-sm hover:bg-ink-light transition-colors">
          Try again
        </button>
      </div>
    </main>
  );
}
