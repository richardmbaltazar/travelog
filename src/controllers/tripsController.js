/**
 * This file contains the controller logic for managing trips and trip planner.
 * It handles creating, retrieving, updating, and deleting trip records.
 */

// Import necessary modules and models
import { connectDB } from '@/lib/mongoose';
import Trip from '@/models/Trip';
import User from '@/models/User';
import { verifyUser } from '@/lib/firebase-admin';

export async function getPastTrips(authHeader) {
  await connectDB();

  var filter = {};

  try {
    await connectDB();

    const uid = verifyUser(authHeader);
    const user = await User.findOne({ uid: uid });

    // If the user is not found, return a 404 response
    if (!user) {
      return new Response(JSON.stringify({ message: 'User not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    filter = { userId: user._id };

    const trips = await Trip.find(filter);

    return new Response(JSON.stringify({ trips: trips }), {
      status: trips.length > 0 ? 200 : 404,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error(err);
    return new Response(
      JSON.stringify({ message: err.message || 'Server error' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}

export async function putPastTrips(
  userId,
  title,
  destination,
  startDate,
  endDate,
  notes
) {
  // Connect to the database and create a new trip with the given fields
  await connectDB();

  const trip = new Trip({
    userId: new ObjectId(userId),
    title: title,
    destination: destination,
    startDate: new Date(startDate),
    endDate: new Date(endDate),
    notes: notes || '',
  });

  // Save the trip to the database
  await trip.save();

  // Return the trip data in the response
  return new Response(JSON.stringify({ trip }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function patchPastTrip(
  tripId,
  title,
  destination,
  startDate,
  endDate,
  notes
) {
  // Connect to the database and find the trip by its ID
  await connectDB();
  const trip = await Trip.findById(tripId);

  // If the trip is not found, return a 404 response
  if (!trip) {
    return new Response(JSON.stringify({ message: 'Trip not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // Update the trip fields if they are provided
  if (title) trip.title = title;
  if (destination) trip.destination = new ObjectId(destination);
  if (startDate) trip.startDate = new Date(startDate);
  if (endDate) trip.endDate = new Date(endDate);
  if (notes) trip.notes = notes;

  // Save the updated trip to the database
  await trip.save();

  // Return the updated trip data in the response
  return new Response(JSON.stringify({ trip }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}
