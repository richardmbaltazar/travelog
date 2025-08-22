import mongoose from "mongoose";

const CitySchema = new mongoose.Schema({
  city: {
    type: String,
    required: true,
    unique: true,
  },
  country: {
    type: String,
    required: true,
  },
  language: [String],
  timeZone: String,
  summary: String,
  image: String,
  transportation: String,
  comments: [
    {
      content: String,
      stars: Number,
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
      postTime: Date,
      editTime: Date,
    },
  ],
});

export default mongoose.models.City || mongoose.model("City", CitySchema);
