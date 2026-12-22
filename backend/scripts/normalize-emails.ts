/**
 * One-off migration for data created by SplitWise Pro v1.
 * v1 stored e-mails with their original casing; v2 looks them up lower-cased.
 *
 *   npm run migrate:emails          # dry run (prints what would change)
 *   npm run migrate:emails -- --apply
 */
import "dotenv/config";
import mongoose from "mongoose";

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set");
  const apply = process.argv.includes("--apply");

  await mongoose.connect(uri);
  const users = mongoose.connection.collection("users");
  const all = await users.find({}).toArray();

  const seen = new Map<string, string>();
  let changed = 0;
  let conflicts = 0;

  for (const u of all) {
    const lower = String(u.email).trim().toLowerCase();
    const owner = seen.get(lower);
    if (owner && owner !== String(u.id)) {
      conflicts++;
      console.warn(`CONFLICT: ${u.email} collides with another account (${owner}); resolve manually.`);
      continue;
    }
    seen.set(lower, String(u.id));
    if (lower !== u.email) {
      changed++;
      console.log(`${apply ? "updating" : "would update"}: ${u.email} -> ${lower}`);
      if (apply) await users.updateOne({ _id: u._id }, { $set: { email: lower } });
    }
  }

  console.log(`\n${all.length} users checked, ${changed} ${apply ? "updated" : "need updating"}, ${conflicts} conflicts.`);
  if (!apply && changed > 0) console.log("Re-run with --apply to write the changes.");
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
