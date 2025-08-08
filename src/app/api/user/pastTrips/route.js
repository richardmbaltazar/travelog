/**
 * @file This file contains the API routes for getting and setting a user's past
 * trips. It allows users to retrieve their past trips and add new trips to
 * their profile.
 * @author Jerry Zhang
 * @module src/app/api/user/pastTrips/route.js
 */

// Import necessary modules and models
import {
  getPastTrips,
  putPastTrips,
  patchPastTrip,
} from '@/controllers/tripsController';

/**
 * Getting the user's past trips
 * @author Jerry Zhang
 * @param {string} uid The user's unique identifier
 * @param {string} userObjectId The user's unique object ID (using this will
 * reduce the number of queries to the database)
 * @returns {Response} The response to the request
 */
export async function POST(request) {
  // Get the user ID from the request body

  let uid;
  let userObjectId;
  try {
    const obj = await request.json();
    uid = obj.uid;
    userObjectId = obj.userObjectId;
  } catch (err) {
    return new Response(error.message || 'Invalid request body', {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // Check if the user ID is provided
  if (!uid && !userObjectId) {
    return new Response(
      JSON.stringify({ error: 'Missing userId and userObjectId' }),
      {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
  try {
    return await getPastTrips(uid, userObjectId);
  } catch (err) {
    return new Response(err, {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

/**
 * Put a new trip into the database
 * @author Jerry Zhang
 * @param {import("mongoose").ObjectId} userId The user's unique object ID
 * that is the same as the _id field in the User model
 * @param {string} title The title of the trip
 * @param {Array<import("mongoose").ObjectId>} destinations The array of
 * destination IDs that are the same as the _id field in the Destination model
 * @param {string} startDate The start date of the trip in ISO format
 * @param {string} endDate The end date of the trip in ISO format
 * @param {string} [notes] Optional notes for the trip
 * @returns {Response} The response to the request
 */
export async function PUT(request) {
  // Get all the fields from the request body
  let userId, title, destinations, startDate, endDate, notes;
  try {
    const body = await request.json();
    userId = body.userId;
    title = body.title;
    destinations = body.destinations;
    startDate = body.startDate;
    endDate = body.endDate;
    notes = body.notes || '';
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Invalid request body' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  // Check the validity of the fields
  if (!userId || !title || !destinations || !startDate || !endDate) {
    return new Response(JSON.stringify({ error: 'Missing required fields' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // Validate field types
  if (
    typeof userId != 'string' ||
    typeof title != 'string' ||
    !Array.isArray(destinations) ||
    typeof startDate != 'string' ||
    typeof endDate != 'string' ||
    (notes && typeof notes != 'string')
  ) {
    return new Response(JSON.stringify({ error: 'Invalid field types' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    return await putPastTrips(
      userId,
      title,
      destinations,
      startDate,
      endDate,
      notes
    );
    // Catch any errors that occur during the process
  } catch (err) {
    // Log the error and return a 500 response with an error message
    return new Response(err, {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

/**
 * Update an existing trip in the database
 * @author Jerry Zhang
 * @param {string} tripId The ID of the trip to update
 * @param {string} [title] The new title of the trip
 * @param {Array<string>} [destinations] The new array of destination IDs
 * @param {string} [startDate] The new start date of the trip in ISO
 * @param {string} [endDate] The new end date of the trip in ISO
 * @param {string} [notes] Optional new notes for the trip
 * @returns
 */
export async function PATCH(request) {
  // Get the trip ID and updated fields from the request body
  let tripId, title, destinations, startDate, endDate, notes;
  try {
    const body = await request.json();
    tripId = body.tripId;
    title = body.title;
    destinations = body.destinations;
    startDate = body.startDate;
    endDate = body.endDate;
    notes = body.notes;
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Invalid request body' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // Check if the trip ID is provided
  if (!tripId) {
    return new Response(JSON.stringify({ error: 'Missing trip ID' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    return await patchPastTrip(
      tripId,
      title,
      destinations,
      startDate,
      endDate,
      notes
    );
    // Catch any errors that occur during the process
  } catch (err) {
    // Log the error and return a 500 response with an error message
    return new Response(err, {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
