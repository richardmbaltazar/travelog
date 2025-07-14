import mongoose from 'mongoose';

// user schema definition
const UserSchema = new mongoose.Schema({
    name: String,
    email: String,
    // password optional if using Firebase, can be used for local fallback
    password: String,
<<<<<<< HEAD
    profilePicture: String, // new addition
=======
>>>>>>> 027da6e (added details to destination, trip, and user)
    created: {
        type: Date,
        default: Date.now,
    },
});

// Avoid redefining model in dev
export default mongoose.models.User || mongoose.model('User', UserSchema);