import mongoose from "mongoose";

// user schema definition
const UserSchema = new mongoose.Schema({
    name: String,
    email: String,
    // password optional if using Firebase, can be used for local fallback
    password: String,

    profilePicture: String, // new addition

    created: {
        type: Date,
        default: Date.now,
    },
});

// Avoid redefining model in dev
export default mongoose.models.User || mongoose.model("User", UserSchema);
