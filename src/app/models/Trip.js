import mongoose from 'mongoose';

<<<<<<< HEAD
<<<<<<< HEAD
=======
>>>>>>> bb12188 (Tested language phrase schema and DB connection)
// Planner Schema
const PlannerSchema = new mongoose.Schema({
    day: Number,
    activities: [String],
}, {_id: false});

<<<<<<< HEAD
=======
>>>>>>> 027da6e (added details to destination, trip, and user)
=======
>>>>>>> bb12188 (Tested language phrase schema and DB connection)
// Trip schema
const TripSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
    },
    title: String, // e.g. "UCSD Roadtrip 2025"
    destinations: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Destination',
    }],
    startDate: Date,
    endDate: Date,
    notes: String,
    createdAt: {
        type: Date,
        default: Date.now,
    },
});

export default mongoose.models.Trip || mongoose.model('Trip', TripSchema);