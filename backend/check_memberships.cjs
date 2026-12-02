
const mongoose = require("mongoose");
require("dotenv").config();

async function checkMemberships() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const ids = [
      new mongoose.Types.ObjectId("6b056fe15602cfcb98f5d525"),
      new mongoose.Types.ObjectId("6b0daef543a700631cdcf80d")
    ];

    const memberships = await mongoose.connection.db
      .collection("organizationmembers")
      .find({
        user: { $in: ids }
      })
      .toArray();

    console.log("\nOrganization Memberships:");
    console.log(JSON.stringify(memberships, null, 2));

  } catch (error) {
    console.error("Error:", error);
  } finally {
    await mongoose.disconnect();
  }
}

checkMemberships();
