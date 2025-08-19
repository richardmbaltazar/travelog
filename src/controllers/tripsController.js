/**
 * This file contains the controller logic for managing trips and trip planner.
 * It handles creating, retrieving, updating, and deleting trip records.
 */

// Import necessary modules and models
import { connectDB } from '@/lib/mongoose';
import Trip from '@/models/Trip';
import User from '@/models/User';
import { verifyUser } from '@/lib/firebase-admin';
import { ObjectId } from 'mongodb';

export async function getTrips(authHeader) {
  await connectDB();
  var filter = {};

  console.log('Auth header: ', authHeader);
  const uid = await verifyUser(authHeader);
  const user = await User.findOne({ uid: uid });

  // If the user is not found, return a 404 response
  if (!user) {
    let error = new Error('User not found!');
    error.status = 404;
    throw error;
  }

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
  notes,
  planner
) {
  // Connect to the database and create a new trip with the given fields
  await connectDB();
  const uid = await verifyUser(authHeader);
  const user = await User.findOne({ uid: uid });

  if (!user) {
    let error = new Error('User not found!');
    error.status = 404;
    throw error;
  }

  const trip = new Trip({
    userId: ObjectId.createFromHexString(user.id),
    title: title,
    destination: destination,
    startDate: new Date(startDate),
    endDate: new Date(endDate),
    notes: notes || '',
    planner: planner || [],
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
  notes,
  planner
) {
  // Connect to the database and find the trip by its ID
  await connectDB();
  const uid = await verifyUser(authHeader);
  const user = await User.findOne({ uid: uid });

  if (!user) {
    let error = new Error('User not found!');
    error.status = 404;
    throw error;
  }

  const trip = await Trip.findById(tripId);

  // If the trip is not found, return a 404 response
  if (!trip) {
    let error = new Error('Trip not found!');
    error.status = 404;
    throw error;
  }

  if (trip.userId != user.id) {
    let error = new Error('This trip does not belong to this user!');
    error.status = 401;
    throw error;
  }

  // Update the trip fields if they are provided
  if (title) trip.title = title;
  if (destination) trip.destination = ObjectId.createFromHexString(destination);
  if (startDate) trip.startDate = new Date(startDate);
  if (endDate) trip.endDate = new Date(endDate);
  if (notes) trip.notes = notes;
  if (planner) trip.planner = planner;

  // Save the updated trip to the database
  await trip.save();

  // Return the updated trip data in the response
  return trip;
}
