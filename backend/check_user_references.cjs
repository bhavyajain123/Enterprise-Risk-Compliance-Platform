const mongoose = require("mongoose");
require("dotenv").config();

async function checkReferences() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const db = mongoose.connection.db;

    const collections = await db.listCollections().toArray();

    const oldAdminId = new mongoose.Types.ObjectId(
      "6b056fe15602cfcb98f5d525"
    );

    const newUserId = new mongoose.Types.ObjectId(
      "6b0daef543a700631cdcf80d"
    );

    for (const collection of collections) {
      const name = collection.name;

      const references = await db.collection(name).find({
        $or: [
          { user: oldAdminId },
          { user: newUserId },
          { createdBy: oldAdminId },
          { createdBy: newUserId },
          { addedBy: oldAdminId },
          { addedBy: newUserId }
        ]
      }).project({
        _id: 1,
        user: 1,
        createdBy: 1,
        addedBy: 1
      }).limit(20).toArray();

      if (references.length) {
        console.log(`\n${name}:`);
        console.log(JSON.stringify(references, null, 2));
      }
    }
  } catch (error) {
    console.error(error);
  } finally {
    await mongoose.disconnect();
  }
}

checkReferences();