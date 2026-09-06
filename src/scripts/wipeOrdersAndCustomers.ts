// ============================================================
// DESTRUCTIVE, IRREVERSIBLE — deletes every Order, and every User whose role
// is not "super_admin", from both MongoDB and Firebase Auth.
//
// Defaults to a dry run (reports what WOULD be deleted, deletes nothing).
// Pass --confirm to actually perform the deletion.
//
// Usage:
//   npx tsx src/scripts/wipeOrdersAndCustomers.ts             (dry run)
//   npx tsx src/scripts/wipeOrdersAndCustomers.ts --confirm   (actually deletes)
// ============================================================
import { getAuth } from "firebase-admin/auth";
import { connectToDatabase } from "../config/db";
import { firebaseApp } from "../config/firebase";
import { Order } from "../models/Order";
import { User } from "../models/User";

async function main() {
  const confirm = process.argv.includes("--confirm");

  await connectToDatabase();

  const orderCount = await Order.countDocuments({});
  const usersToDelete = await User.find({ role: { $ne: "super_admin" } }).select("email name role firebaseUid");
  const keptSuperAdmins = await User.find({ role: "super_admin" }).select("email name");

  console.log(`Orders to delete: ${orderCount}`);
  console.log(`Users to delete (role != super_admin): ${usersToDelete.length}`);
  for (const u of usersToDelete) console.log(`  - ${u.email} (${u.name}) [${u.role}]`);
  console.log(`super_admin accounts kept: ${keptSuperAdmins.length}`);
  for (const u of keptSuperAdmins) console.log(`  - ${u.email} (${u.name})`);

  if (!confirm) {
    console.log("\nDry run only — nothing was deleted. Re-run with --confirm to actually delete.");
    process.exit(0);
  }

  console.log("\n--confirm passed. Deleting for real...");

  const orderResult = await Order.deleteMany({});
  console.log(`Deleted ${orderResult.deletedCount} orders from MongoDB.`);

  const auth = getAuth(firebaseApp);
  let firebaseDeleted = 0;
  let firebaseFailed = 0;
  for (const u of usersToDelete) {
    try {
      await auth.deleteUser(u.firebaseUid);
      firebaseDeleted++;
    } catch (err) {
      firebaseFailed++;
      console.error(`  Firebase delete failed for ${u.email} (uid ${u.firebaseUid}):`, err instanceof Error ? err.message : err);
    }
  }
  console.log(`Firebase Auth: deleted ${firebaseDeleted}, failed ${firebaseFailed}.`);

  const userResult = await User.deleteMany({ role: { $ne: "super_admin" } });
  console.log(`Deleted ${userResult.deletedCount} user documents from MongoDB.`);

  console.log("Done.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Wipe failed:", err);
  process.exit(1);
});
