import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-3xl">
        <div className="flex items-baseline justify-between mb-2">
          <span className="font-mono text-xs tracking-widest text-paper/50 uppercase">
            No. 0001 · Ledger Reset
          </span>
          <span className="font-mono text-xs tracking-widest text-paper/50 uppercase">
            Est. today
          </span>
        </div>

        <div className="bg-paper receipt-edge rounded-b-sm shadow-2xl px-8 py-10 sm:px-14 sm:py-14 relative">
          <h1 className="font-display font-bold text-4xl sm:text-5xl text-charcoal leading-tight">
            Stop tallying.
            <br />
            <span className="text-owed">Start settling.</span>
          </h1>
          <p className="mt-5 text-charcoal/70 text-base sm:text-lg max-w-xl leading-relaxed">
            Five friends on a trip can rack up ten IOUs from one shared kitty.
            SplitWise Pro runs a cash-flow minimization pass on the group
            ledger and hands back the fewest payments needed to zero
            everyone out.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/register"
              className="bg-ink text-paper font-medium px-6 py-3 rounded-sm hover:bg-ink-light transition-colors"
            >
              Open a ledger
            </Link>
            <Link
              href="/login"
              className="border border-charcoal/20 text-charcoal font-medium px-6 py-3 rounded-sm hover:bg-charcoal/5 transition-colors"
            >
              Sign in
            </Link>
          </div>

          <div className="mt-10 pt-6 border-t border-dashed border-charcoal/20 grid grid-cols-3 gap-4 font-mono text-xs text-charcoal/60">
            <div>
              <div className="text-charcoal font-semibold text-sm">Greedy match</div>
              creditor ↔ debtor
            </div>
            <div>
              <div className="text-charcoal font-semibold text-sm">O(n log n)</div>
              near-optimal, fast
            </div>
            <div>
              <div className="text-charcoal font-semibold text-sm">Integer math</div>
              no rounding drift
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
