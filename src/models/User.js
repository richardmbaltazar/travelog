import mongoose from 'mongoose';

// user schema definition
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
  // password optional if using Firebase, can be used for local fallback
  password: String,
  profilePicture: String,
  created: {
    type: Date,
    default: Date.now,
  },
});

// Avoid redefining model in dev
export default mongoose.models.User || mongoose.model('User', UserSchema);
