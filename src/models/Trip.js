import mongoose from "mongoose";

const ActivitySchema = new mongoose.Schema(
  {
    placeId: {
      // google maps placeid
      type: String,
      required: true,
    },
    startTime: Date,
    endTime: Date,
    inPlanner: Boolean,
  },
  { _id: false },
);

// Trip schema
const TripSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
  title: String, // e.g. "UCSD Roadtrip 2025"
  planner: [ActivitySchema],
  destination: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "City",
  },
  startDate: Date,
  endDate: Date,
  travelerIds: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  ],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.models.Trip || mongoose.model("Trip", TripSchema);
