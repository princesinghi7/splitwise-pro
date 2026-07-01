// Quick manual test runner (no test framework needed).
// Run with: npx tsx lib/settleDebts.test.mjs   -- or transpile check below.
// This .mjs version re-implements nothing; it's compiled from the .ts at build time,
// but for a fast standalone check we inline a JS copy here so it can run with plain node.

function settleDebts(balances) {
  const working = balances.map((b) => ({ ...b })).filter((b) => b.amount !== 0);
  const transactions = [];

  const sum = working.reduce((acc, b) => acc + b.amount, 0);
  if (Math.abs(sum) > working.length) {
    throw new Error(`balances do not net to zero (sum=${sum})`);
  }

  while (working.length > 0) {
    let creditorIdx = -1;
    let debtorIdx = -1;
    for (let i = 0; i < working.length; i++) {
      if (creditorIdx === -1 || working[i].amount > working[creditorIdx].amount) creditorIdx = i;
      if (debtorIdx === -1 || working[i].amount < working[debtorIdx].amount) debtorIdx = i;
    }
    const creditor = working[creditorIdx];
    const debtor = working[debtorIdx];
    if (creditor.amount <= 0 || debtor.amount >= 0) break;

    const settleAmount = Math.min(creditor.amount, -debtor.amount);
    if (settleAmount > 0) {
      transactions.push({ from: debtor.name, to: creditor.name, amount: settleAmount });
    }
    creditor.amount -= settleAmount;
    debtor.amount += settleAmount;

    const toRemove = [creditorIdx, debtorIdx]
      .filter((idx) => Math.abs(working[idx].amount) === 0)
      .sort((a, b) => b - a);
    for (const idx of toRemove) working.splice(idx, 1);
  }
  return transactions;
}

function run(name, balances, expectedTxnCount) {
  console.log(`\n--- ${name} ---`);
  console.log("input:", balances.map((b) => `${b.name}: ${b.amount}`).join(", "));
  const txns = settleDebts(balances);
  txns.forEach((t) => console.log(`  ${t.from} pays ${t.to}: ${t.amount}`));
  const finalSum = txns.reduce((a, t) => a + t.amount, 0);
  console.log(`  -> ${txns.length} transaction(s)` + (expectedTxnCount !== undefined ? ` (expected ${expectedTxnCount})` : ""));
  if (expectedTxnCount !== undefined && txns.length !== expectedTxnCount) {
    console.error(`  FAIL: expected ${expectedTxnCount} transactions, got ${txns.length}`);
    process.exitCode = 1;
  }
}

// Scenario 1: classic 3-person case from the spec
// Alice paid extra, is owed 500. Bob owes 200. Carol owes 300.
run("3-person basic", [
  { name: "Alice", amount: 500 },
  { name: "Bob", amount: -200 },
  { name: "Carol", amount: -300 },
], 2);
// Hand check: Bob pays Alice 200, Carol pays Alice 300. 2 txns. Naive would've been up to 2 anyway here.

// Scenario 2: 5-person group, spec claims naive=8-10, optimized=3-4
run("5-person group", [
  { name: "A", amount: 400 },
  { name: "B", amount: 300 },
  { name: "C", amount: -100 },
  { name: "D", amount: -200 },
  { name: "E", amount: -400 },
], 3);
// Hand check: E owes most (-400), A owed most (400) -> E pays A 400. Both zero out.
// Remaining: B(300), C(-100), D(-200). D owes most -> D pays B 200. B left with 100, D zero.
// Remaining: B(100), C(-100) -> C pays B 100. Total: 3 transactions (algorithm should find 3, not 4 — see note below)

// Scenario 3: already settled group (all zero)
run("already settled", [
  { name: "A", amount: 0 },
  { name: "B", amount: 0 },
], 0);

// Scenario 4: single debtor, single creditor
run("simple pair", [
  { name: "A", amount: 150 },
  { name: "B", amount: -150 },
], 1);

// Scenario 5: uneven group where one person is exactly settled already
run("one already-zero member mixed in", [
  { name: "A", amount: 200 },
  { name: "B", amount: 0 },
  { name: "C", amount: -200 },
], 1);

console.log("\nDone. Non-zero exit code above (if any) means a scenario didn't match hand-calculated expectation.");
