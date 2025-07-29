/**
 * @file This file contains the API routes for getting and setting a user's past 
 * trips. It allows users to retrieve their past trips and add new trips to
 * their profile.
 * @author Jerry Zhang
 * @module src/app/api/user/pastTrips/route.js
 */

// Import necessary modules and models
import { connectDB } from "@/app/lib/mongoose";
import mongoose from "mongoose";
import Trip from "@/app/models/Trip";
import User from "@/app/models/User";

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
    const { uid, userObjectId } = await request.json()

    // Check if the user ID is provided
    if (!uid && !userObjectId) {
        return new Response(
            JSON.stringify({ error: "Missing userId and userObjectId" }),
            {
                status: 400,
                headers: { "Content-Type": "application/json" },
            }
        );
    }
    var filter = {};
    

    try {
        // Connect to the database and fetch the user's trips
        await connectDB()
        
        

        // If both userId and userObjectId are provided, prioritize userObjectId
        // If userObjectId is provided, use it to filter the trips
        if (userObjectId && !uid) {
            filter = { userId: new mongoose.Types.ObjectId(userObjectId) };
        // If only uid is provided, find the object ID of the user
        } else if (uid && !userObjectId) {
            // Find the user by their unique identifier
            const user = await User.findOne({ uid: uid });

            // If the user is not found, return a 404 response
            if (!user) {
                return new Response(JSON.stringify({ message: "User not found" }), {
                    status: 404,
                    headers: { "Content-Type": "application/json" },
                });
            }

            filter = { userId: user._id };
        } else {
            filter = { userId: new mongoose.Types.ObjectId(userObjectId) };
        }
        const trips = await Trip.find(filter)

        return new Response(JSON.stringify({ trips: trips }), {
            status: trips.length > 0 ? 200 : 404,
            headers: { "Content-Type": "application/json" },
        });
    } catch ( err ) {
        // Log the error and return a 500 response with an error message
        console.error(err);
        return new Response(
        JSON.stringify({ error: err }),
            {
                status: 500,
                headers: {
                "Content-Type": "application/json",
                },
            }
        );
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
    const { userId, title, destinations, startDate, endDate, notes } = 
        await request.json();
    
    // Check the validity of the fields
    if ( !userId || !title || !destinations || !startDate || !endDate ) {
        return new Response(
            JSON.stringify({ error: "Missing required fields" }),
            {
                status: 400,
                headers: { "Content-Type": "application/json" },
            }
        );
    }

    // Validate field types
    if ( typeof userId != "string" || typeof title != "string" ||
        !Array.isArray(destinations) || typeof startDate != "string" ||
        typeof endDate != "string" || (notes && typeof notes != "string") ) {
        return new Response(
            JSON.stringify({ error: "Invalid field types" }),
            {
                status: 400,
                headers: { "Content-Type": "application/json" },
            }
        );
    }

    try {
        // Connect to the database and create a new trip with the given fields
        await connectDB();
        const trip = new Trip({
            userId: new mongoose.Types.ObjectId(userId),
            title: title,
            destinations: new mongoose.Types.ObjectId(destinations),
            startDate: new Date(startDate),
            endDate: new Date(endDate),
            notes: notes || "",
        });

        // Save the trip to the database
        await trip.save();

        // Return the trip data in the response
        return new Response(JSON.stringify({ trip }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
        });
    // Catch any errors that occur during the process
    } catch (err) {
        // Log the error and return a 500 response with an error message
        console.error(err);
        return new Response(
            JSON.stringify({ error: "Unable to create trip!" }),
            {
                status: 500,
                headers: { "Content-Type": "application/json" },
            }
        );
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
    const { tripId, title, destinations, startDate, endDate, notes } = 
        await request.json();

    // Check if the trip ID is provided
    if (!tripId) {
        return new Response(
            JSON.stringify({ error: "Missing trip ID" }),
            {
                status: 400,
                headers: { "Content-Type": "application/json" },
            }
        );
    }

    try {
        // Connect to the database and find the trip by its ID
        await connectDB();
        const trip = await Trip.findById(tripId);

        // If the trip is not found, return a 404 response
        if (!trip) {
            return new Response(JSON.stringify({ message: "Trip not found" }), {
                status: 404,
                headers: { "Content-Type": "application/json" },
            });
        }

        // Update the trip fields if they are provided
        if (title) trip.title = title;
        if (destinations) trip.destinations = destinations;
        if (startDate) trip.startDate = new Date(startDate);
        if (endDate) trip.endDate = new Date(endDate);
        if (notes) trip.notes = notes;

        // Save the updated trip to the database
        await trip.save();

        // Return the updated trip data in the response
        return new Response(JSON.stringify({ trip }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
        });
    } catch (err) {
        // Log the error and return a 500 response with an error message
        console.error(err);
        return new Response(
            JSON.stringify({ error: "Unable to update trip!" }),
            {
                status: 500,
                headers: { "Content-Type": "application/json" },
            }
        );
    }
}
