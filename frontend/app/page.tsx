import Link from "next/link";
import { formatMoney } from "@/lib/money";

// Illustrative sample only: 4 friends, ₹36,000 of shared spending, split equally (₹9,000 each).
// Net positions: Aarav +15,000 · Bhavna −2,600 · Chirag −5,400 · Divya −7,000 → 3 payments clear everyone.
const expenses = [
  { what: "Beach villa", who: "Aarav", amount: 2_400_000 },
  { what: "Dinner", who: "Bhavna", amount: 640_000 },
  { what: "Scooter hire", who: "Chirag", amount: 360_000 },
  { what: "Fuel", who: "Divya", amount: 200_000 },
];

const payments = [
  { from: "Divya", to: "Aarav", amount: 700_000 },
  { from: "Chirag", to: "Aarav", amount: 540_000 },
  { from: "Bhavna", to: "Aarav", amount: 260_000 },
];

const steps = [
  { title: "Create a group", body: "Name it, then add friends by the email they signed up with." },
  { title: "Log what was spent", body: "Enter the amount and who paid. Split it equally, by exact amounts, or by percentage." },
  { title: "Settle with fewer payments", body: "SplitWise Pro works out who pays whom so everyone ends at zero. Mark each payment as done when it happens." },
];

const assurances = [
  { title: "Exact to the paisa", body: "Money is stored as whole paise, so every split adds up to the expense total with no rounding drift." },
  { title: "Fix mistakes in one tap", body: "Delete an expense or undo a payment and every balance recalculates straight away." },
  { title: "Only the right people confirm", body: "A payment can only be recorded by the person paying or the person receiving it." },
  { title: "Private to the group", body: "Only members can open a group, see its expenses, or add to it." },
];

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* ---------- top bar ---------- */}
      <header className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-6 flex items-center justify-between gap-2">
        <Link href="/" className="font-display font-bold text-xl sm:text-2xl text-paper whitespace-nowrap">
          SplitWise <span className="text-stamp">Pro</span>
        </Link>
        <nav className="flex items-center gap-1 sm:gap-3">
          <Link href="/login" className="text-sm font-medium text-paper/80 hover:text-paper px-3 py-2 whitespace-nowrap">
            Sign in
          </Link>
          <Link href="/register" className="text-sm font-medium bg-paper text-ink px-4 py-2 rounded-sm hover:bg-paper-dim transition-colors whitespace-nowrap">
            Open a ledger
          </Link>
        </nav>
      </header>

      <main className="flex-1">
        {/* ---------- hero ---------- */}
        <section className="max-w-6xl mx-auto px-6 pt-8 pb-20 lg:pt-14 lg:pb-28 grid lg:grid-cols-[1.05fr_1fr] gap-14 items-center">
          <div>
            <h1 className="font-display font-bold text-5xl lg:text-6xl text-paper leading-[1.05]">
              Stop tallying.
              <br />
              <span className="text-stamp">Start settling.</span>
            </h1>
            <p className="mt-6 text-paper/75 text-lg leading-relaxed max-w-xl">
              Five friends on a trip can rack up ten IOUs from one shared kitty. SplitWise Pro works out who owes whom
              and hands back the fewest payments needed to zero everyone out.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/register" className="bg-paper text-ink font-semibold px-7 py-3.5 rounded-sm hover:bg-paper-dim transition-colors">
                Open a ledger
              </Link>
              <Link href="/login" className="border border-paper/30 text-paper font-medium px-7 py-3.5 rounded-sm hover:bg-paper/10 transition-colors">
                Sign in
              </Link>
            </div>
            <dl className="mt-12 pt-6 border-t border-dashed border-paper/20 grid grid-cols-3 gap-6 max-w-xl">
              <div>
                <dt className="font-display font-semibold text-paper">At most n − 1</dt>
                <dd className="text-sm text-paper/60 mt-1">payments for a group of n people</dd>
              </div>
              <div>
                <dt className="font-display font-semibold text-paper">3 split modes</dt>
                <dd className="text-sm text-paper/60 mt-1">equal, exact amounts, percentage</dd>
              </div>
              <div>
                <dt className="font-display font-semibold text-paper">Zero drift</dt>
                <dd className="text-sm text-paper/60 mt-1">integer paise, never floats</dd>
              </div>
            </dl>
          </div>

          {/* sample ledger */}
          <figure className="lg:rotate-[1.5deg] lg:ml-auto w-full max-w-md mx-auto lg:mx-0">
            <div className="bg-paper receipt-edge rounded-b-sm shadow-2xl px-7 py-8 text-charcoal">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="font-display font-bold text-xl">Goa trip</h2>
                <span className="font-mono text-xs text-charcoal/50">4 friends · split equally</span>
              </div>

              <ul className="mt-5 space-y-2.5">
                {expenses.map((e) => (
                  <li key={e.what} className="flex items-baseline justify-between gap-3 text-sm">
                    <span>
                      {e.what} <span className="text-charcoal/50">· paid by {e.who}</span>
                    </span>
                    <span className="font-mono font-semibold">{formatMoney(e.amount)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 pt-3 border-t border-dashed border-charcoal/25 flex justify-between text-sm">
                <span className="text-charcoal/60">Total · {formatMoney(900_000)} each</span>
                <span className="font-mono font-bold">{formatMoney(3_600_000)}</span>
              </div>

              <h3 className="mt-7 font-display font-semibold text-owed">Settle up</h3>
              <ul className="mt-3 space-y-2">
                {payments.map((p) => (
                  <li key={p.from} className="flex items-center justify-between gap-3 border border-owed/30 bg-owed-light/50 rounded-sm px-3 py-2 text-sm">
                    <span>
                      <span className="font-semibold">{p.from}</span> <span className="text-charcoal/50">pays</span>{" "}
                      <span className="font-semibold">{p.to}</span>
                    </span>
                    <span className="font-mono font-semibold">{formatMoney(p.amount)}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-6 flex justify-end">
                <span className="inline-block border-4 border-owed text-owed font-display font-bold px-4 py-1.5 rounded-sm rotate-[-4deg]">
                  SETTLED IN 3 PAYMENTS
                </span>
              </div>
            </div>
            <figcaption className="mt-3 text-center text-xs text-paper/50">A sample group. Amounts are illustrative.</figcaption>
          </figure>
        </section>

        {/* ---------- how it works ---------- */}
        <section className="bg-ink-light">
          <div className="max-w-6xl mx-auto px-6 py-16 lg:py-20">
            <h2 className="font-display font-bold text-3xl text-paper">From shared bill to zero in three steps</h2>
            <ol className="mt-10 grid md:grid-cols-3 gap-10 md:gap-0">
              {steps.map((s, i) => (
                <li key={s.title} className={`md:px-8 first:md:pl-0 last:md:pr-0 ${i > 0 ? "md:border-l md:border-dashed md:border-paper/25" : ""}`}>
                  <div className="font-display font-bold text-4xl text-stamp">{i + 1}</div>
                  <h3 className="mt-3 font-display font-semibold text-xl text-paper">{s.title}</h3>
                  <p className="mt-2 text-paper/70 leading-relaxed">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------- assurances ---------- */}
        <section className="bg-paper text-charcoal">
          <div className="max-w-6xl mx-auto px-6 py-16 lg:py-20 grid lg:grid-cols-[1fr_1.4fr] gap-10 lg:gap-16">
            <div>
              <h2 className="font-display font-bold text-3xl leading-tight">Made to be trusted with real money</h2>
              <p className="mt-4 text-charcoal/70 leading-relaxed max-w-md">
                Trips, flats and dinners all end the same way: someone has to ask for the money. Keep the numbers exact and
                the record clear so nobody has to.
              </p>
            </div>
            <ul className="divide-y divide-dashed divide-charcoal/25">
              {assurances.map((a) => (
                <li key={a.title} className="py-5 first:pt-0 last:pb-0">
                  <h3 className="font-display font-semibold text-lg">{a.title}</h3>
                  <p className="mt-1 text-charcoal/70 leading-relaxed">{a.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ---------- closing call to action ---------- */}
        <section className="max-w-6xl mx-auto px-6 py-16 lg:py-20 flex flex-wrap items-center justify-between gap-6">
          <h2 className="font-display font-bold text-3xl text-paper max-w-xl">Start your first ledger and see who owes what.</h2>
          <Link href="/register" className="bg-stamp text-ink font-semibold px-7 py-3.5 rounded-sm hover:brightness-110 transition">
            Open a ledger
          </Link>
        </section>
      </main>

      <footer className="border-t border-paper/10">
        <div className="max-w-6xl mx-auto px-6 py-6 flex flex-wrap items-center justify-between gap-3 text-sm text-paper/50">
          <span>SplitWise Pro</span>
          <span className="flex gap-5">
            <Link href="/login" className="hover:text-paper">Sign in</Link>
            <Link href="/register" className="hover:text-paper">Create account</Link>
          </span>
        </div>
      </footer>
    </div>
  );
}
