import admin from "firebase-admin";
import mongoose from "mongoose";
import serviceAccount from "../../firebase-service-account.json" assert { type: "json" };
import dotenv from "dotenv";

dotenv.config();
const MONGODB_URI = process.env.MONGODB_URI;

await mongoose.connect(MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const UserSchema = new mongoose.Schema({
  uid: {
    type: String,
    required: true,
  },
  name: String,
  email: {
    type: String,
    required: true,
  },
  password: String,
  profilePicture: String,
  created: {
    type: Date,
    default: Date.now,
  },
});

const User = mongoose.models.User || mongoose.model("User", UserSchema);

async function syncAllUsers(nextPageToken) {
  const listUsersResult = await admin.auth().listUsers(1000, nextPageToken);

  for (const fbUser of listUsersResult.users) {
    const exists = await User.findOne({ uid: fbUser.uid });
    if (exists) {
      console.log(`User ${fbUser.email} already exists`);
      continue;
    }

    const newUser = new User({
      uid: fbUser.uid,
      email: fbUser.email,
      name: fbUser.displayName || null,
      profilePicture: fbUser.photoURL || null,
    });

    await newUser.save();
    console.log(`Added ${fbUser.email} to database`);
  }

  if (listUsersResult.pageToken) {
    return syncAllUsers(listUsersResult.pageToken);
  }
}

syncAllUsers()
  .then(() => {
    console.log("All users synced");
    mongoose.disconnect();
  })
  .catch((err) => {
    console.error("Error syncing users: ", err);
    mongoose.disconnect();
  });
