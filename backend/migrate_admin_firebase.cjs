
const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

const ADMIN_ID = "6b056fe15602cfcb98f5d525";
const EMPLOYEE_ID = "6b0daef543a700631cdcf80d";

const ADMIN_EMAIL = "bhavya@gmail.com";
const NEW_EMAIL = "bhavy1907@gmail.com";
const FIREBASE_UID = "FlLKxDKdwfQivYlHUIJeykHJt0k2";

async function migrateAdmin() {
  let session;

  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected successfully");

    session = await mongoose.startSession();

    const db = mongoose.connection.db;
    const users = db.collection("users");

    const adminId = new mongoose.Types.ObjectId(ADMIN_ID);
    const employeeId = new mongoose.Types.ObjectId(EMPLOYEE_ID);

    const admin = await users.findOne({ _id: adminId });
    const employee = await users.findOne({ _id: employeeId });

    if (!admin || !employee) {
      throw new Error("Admin or employee document not found.");
    }

    if (admin.email !== ADMIN_EMAIL || admin.role !== "admin") {
      throw new Error("Admin account verification failed. Migration stopped.");
    }

    if (
      employee.email !== NEW_EMAIL ||
      employee.firebaseUid !== FIREBASE_UID
    ) {
      throw new Error("Firebase employee account verification failed.");
    }

    const emailConflict = await users.findOne({
      email: NEW_EMAIL,
      _id: { $nin: [adminId, employeeId] }
    });

    if (emailConflict) {
      throw new Error("Target email is already used by another account.");
    }

    const uidConflict = await users.findOne({
      firebaseUid: FIREBASE_UID,
      _id: { $nin: [adminId, employeeId] }
    });

    if (uidConflict) {
      throw new Error("Firebase UID is already linked to another account.");
    }

    // Save both original documents before migration.
    const backupPath = path.join(
      __dirname,
      `users-backup-${Date.now()}.json`
    );

    fs.writeFileSync(
      backupPath,
      JSON.stringify({ admin, employee }, null, 2)
    );

    console.log("Backup created:", backupPath);

    const archivedEmail =
      `archived-${EMPLOYEE_ID}@invalid.local`;

    await session.withTransaction(async () => {
      const now = new Date();

      // Release the actual email and Firebase UID from employee.
      const employeeUpdate = await users.updateOne(
        {
          _id: employeeId,
          email: NEW_EMAIL,
          firebaseUid: FIREBASE_UID
        },
        {
          $set: {
            email: archivedEmail,
            updatedAt: now
          },
          $unset: {
            firebaseUid: ""
          }
        },
        { session }
      );

      if (employeeUpdate.modifiedCount !== 1) {
        throw new Error("Employee update failed.");
      }

      // Link Firebase identity and actual email to existing admin.
      const adminUpdate = await users.updateOne(
        {
          _id: adminId,
          email: ADMIN_EMAIL,
          role: "admin"
        },
        {
          $set: {
            email: NEW_EMAIL,
            firebaseUid: FIREBASE_UID,
            updatedAt: now
          }
        },
        { session }
      );

      if (adminUpdate.modifiedCount !== 1) {
        throw new Error("Admin update failed.");
      }
    });

    const updatedAdmin = await users.findOne({ _id: adminId });
    const updatedEmployee = await users.findOne({ _id: employeeId });

    console.log("\nMigration successful!");
    console.log("\nUpdated admin:");
    console.log({
      id: updatedAdmin._id.toString(),
      email: updatedAdmin.email,
      role: updatedAdmin.role,
      firebaseUid: updatedAdmin.firebaseUid
    });

    console.log("\nPreserved employee:");
    console.log({
      id: updatedEmployee._id.toString(),
      email: updatedEmployee.email,
      role: updatedEmployee.role,
      firebaseUid: updatedEmployee.firebaseUid || null
    });

  } catch (error) {
    console.error("\nMigration failed:", error.message);
    console.error("No partial transaction should remain.");
} finally {
  if (session) {
    await session.endSession();
  }

  await mongoose.disconnect();
}    await session.endSession();
    await mongoose.disconnect();
  }


migrateAdmin();
