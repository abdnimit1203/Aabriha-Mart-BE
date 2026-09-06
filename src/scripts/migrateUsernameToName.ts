// ============================================================
// One-time migration: renames the `username` field to `name` on every
// existing User document, then drops the now-stale `username_1` unique
// index (the schema itself already dropped the `unique` constraint —
// this just brings the live collection in line with it).
//
// Defaults to a dry run (reports what WOULD change, changes nothing).
// Pass --confirm to actually perform the migration.
//
// Usage:
//   npx tsx src/scripts/migrateUsernameToName.ts             (dry run)
//   npx tsx src/scripts/migrateUsernameToName.ts --confirm    (actually migrates)
// ============================================================
import { connectToDatabase } from "../config/db";
import { User } from "../models/User";

async function main() {
  const confirm = process.argv.includes("--confirm");

  await connectToDatabase();

  const docsToMigrate = await User.collection.find({ username: { $exists: true } }).toArray();
  console.log(`Documents with a 'username' field to rename: ${docsToMigrate.length}`);
  for (const d of docsToMigrate) {
    console.log(`  - ${d.email}: "${d.username}" -> name`);
  }

  const indexes = await User.collection.indexes();
  const hasUsernameIndex = indexes.some((i) => i.name === "username_1");
  console.log(`Stale 'username_1' unique index present: ${hasUsernameIndex}`);

  if (!confirm) {
    console.log("\nDry run only — nothing was changed. Re-run with --confirm to actually migrate.");
    process.exit(0);
  }

  console.log("\n--confirm passed. Migrating for real...");

  const renameResult = await User.collection.updateMany(
    { username: { $exists: true } },
    [{ $set: { name: "$username" } }, { $unset: "username" }]
  );
  console.log(`Renamed username -> name on ${renameResult.modifiedCount} document(s).`);

  if (hasUsernameIndex) {
    await User.collection.dropIndex("username_1");
    console.log("Dropped stale 'username_1' unique index.");
  }

  console.log("Done.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
