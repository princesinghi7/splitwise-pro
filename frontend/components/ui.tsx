import type { ReactNode } from "react";

export const inputClass =
  "w-full border border-charcoal/20 rounded-sm px-3 py-2 bg-white/60 focus:outline-none focus:ring-2 focus:ring-owed";
export const labelClass = "block text-xs font-mono uppercase tracking-wide text-charcoal/60 mb-1";
export const primaryButton =
  "bg-ink text-paper font-medium rounded-sm hover:bg-ink-light transition-colors disabled:opacity-50";

export function ErrorNote({ children, className = "" }: { children: ReactNode; className?: string }) {
  if (!children) return null;
  return (
    <p role="alert" className={`text-owe text-sm ${className}`}>
      {children}
    </p>
  );
}

export function FullPageMessage({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <p className="font-mono text-xs uppercase tracking-widest text-paper/60" role="status">
        {children}
      </p>
    </main>
  );
}

export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="text-center py-10">
      <ErrorNote>{message}</ErrorNote>
      <button onClick={onRetry} className="mt-3 text-sm font-medium bg-ink text-paper px-4 py-2 rounded-sm hover:bg-ink-light transition-colors">
        Retry
      </button>
    </div>
  );
}
