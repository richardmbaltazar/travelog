import mongoose from "mongoose";

const DaySchema = new mongoose.Schema(
  {
    open: {
      day: Number,
      hour: Number,
      minute: Number,
    },
    close: {
      day: Number,
      hour: Number,
      minute: Number,
    },
  },
  { _id: false },
);

const OpenHoursSchema = new mongoose.Schema(
  {
    openNow: Boolean,
    periods: [DaySchema],
    weekdayDescriptions: [String],
  },
  { _id: false },
);

const PhotoSchema = new mongoose.Schema(
  {
    name: String,
    widthPx: Number,
    heightPX: Number,
    authorAttributions: [
      {
        displayName: String,
        uri: String,
        photoUri: String,
      },
    ],
    flagContentUri: String,
    googleMapsUri: String,
  },
  { _id: false },
);

const GoogleMapsPlaceSchema = new mongoose.Schema({
  placeId: { type: String, index: true, unique: true },
  place: {
    types: [String],
    formattedAddress: String,
    location: {
      latitude: Number,
      longitude: Number,
    },
    rating: Number,
    googleMapsUri: String,
    websiteUri: String,
    regularOpeningHours: OpenHoursSchema,
    businessStatus: String,
    userRatingCount: Number,
    displayName: {
      text: String,
      languageCode: String,
    },
    editorialSummary: {
      text: String,
      languageCode: String,
    },
    photos: [PhotoSchema],
    priceLevel: String,
  },
  last_updated: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.models.GoogleMapsPlace ||
  mongoose.model("GoogleMapsPlace", GoogleMapsPlaceSchema);
