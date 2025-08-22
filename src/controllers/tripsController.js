/**
 * This file contains the controller logic for managing trips and trip planner.
 * It handles creating, retrieving, updating, and deleting trip records.
 */

// Import necessary modules and models
import { connectDB } from "@/lib/mongoose";
import Trip from "@/models/Trip";
import User from "@/models/User";
import { verifyUser } from "@/lib/firebase-admin";
import { ObjectId } from "mongodb";
import { HTTPError } from "@/lib/errors";
import { checkPlaceExists } from "./mapsController";

export async function getTrips(authHeader) {
  await connectDB();
  var filter = {};

  const uid = await verifyUser(authHeader);
  const user = await User.findOne({ uid: uid });

  // If the user is not found, return a 404 response
  if (!user) throw new HTTPError("User not found", 404);

  filter = { userId: user.id };
  const trips = await Trip.find(filter);
  return trips;
}

export async function postTrips(
  authHeader,
  title,
  destination,
  startDate,
  endDate,
  planner,
  travelerIds,
) {
  // Connect to the database and create a new trip with the given fields
  await connectDB();
  const uid = await verifyUser(authHeader);
  const user = await User.findOne({ uid: uid });

  if (!user) throw new HTTPError("User not found", 404);

  const trip = new Trip({
    userId: ObjectId.createFromHexString(user.id),
    title: title,
    destination: destination,
    startDate: new Date(startDate),
    endDate: new Date(endDate),
    planner: planner || [],
    travelerIds: travelerIds || [],
  });

  // Save the trip to the database
  await trip.save();

  // Return the trip data in the response
  return trip;
}

export async function patchTrip(
  authHeader,
  tripId,
  title,
  destination,
  startDate,
  endDate,
  planner,
  travelerIds,
) {
  // Connect to the database and find the trip by its ID
  await connectDB();
  const uid = await verifyUser(authHeader);
  const user = await User.findOne({ uid: uid });

  if (!user) throw new HTTPError("User not found", 404);

  const trip = await Trip.findById(tripId);

  // If the trip is not found, return a 404 response
  if (!trip) throw new HTTPError("Trip not found", 404);

  if (trip.userId != user.id)
    throw new HTTPError("This trip does not belong to this user!", 401);

  // Update the trip fields if they are provided
  if (title) trip.title = title;
  if (destination) trip.destination = ObjectId.createFromHexString(destination);
  if (startDate) trip.startDate = new Date(startDate);
  if (endDate) trip.endDate = new Date(endDate);
  if (planner) trip.planner = planner;
  if (travelerIds) trip.travelerIds = travelerIds;

  // Save the updated trip to the database
  await trip.save();

  // Return the updated trip data in the response
  return trip;
}

export async function putPlanner(authHeader, tripId, placeId) {
  await connectDB();
  const uid = await verifyUser(authHeader);
  const user = await User.findOne({ uid: uid });

  if (!user) throw new HTTPError("User not found", 404);
  const trip = await Trip.findById(tripId);
  if (!trip) throw new HTTPError("Trip not found", 404);
  if (trip.userId != user.id)
    throw new HTTPError("This trip does not belong to the user", 401);

  const validPlace = await checkPlaceExists(placeId);
  if (!validPlace) throw new HTTPError("Invalid placeId", 401);

  const newPlace = {
    placeId,
    inPlanner: false,
  };
  trip.planner.push(newPlace);
  await trip.save();
  return trip;
}

export async function deleteTrip(authHeader, tripId) {
  await connectDB();
  const uid = await verifyUser(authHeader);
  const user = await User.findOne({ uid: uid });

  if (!user) throw new HTTPError("User not found", 404);
  const trip = await Trip.findById(tripId);
  if (!trip) throw new HTTPError("Trip not found", 404);
  if (trip.userId != user.id)
    throw new HTTPError("This trip does not belong to the user", 401);

  const result = await Trip.findByIdAndDelete(tripId);
  return result;
}
