import mongoose from 'mongoose';

// Planner Schema
const PlannerSchema = new mongoose.Schema({
    day: Number,
    activities: [String],
}, {_id: false});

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