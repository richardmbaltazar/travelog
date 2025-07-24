# Travelog Backend

This document is to serve as a documentation for all the implemented backend
routes. All body data is in JSON format.

Please fill out `.example_env` and rename it to `.env` for this functionality to
work.

## All the routes
- [Current Weather](#current-weather)
- [Forecast Weather](#forecast-weather)
- [Get/Set User Past Trips](#getset-user-past-trips)

### Current Weather
GET /api/weather/[city]/current
- Params:
    - City (string)
        - The location data (e.g. name/zipcode) of the location to get the
        weather for
- Returns:
    - A detail object of the current weather at the location

### Forecast Weather
GET /api/weather/[city]/forecast/[days]
- Params:
    - City (string)
        - The location data (e.g. name/zipcode) of the location to get the
        weather for
    - Days (string)
        - the number of days from today to get the forecast, must be between
        1 and 14 inclusive
- Returns:
    - A detail object of the forecast weather (from current to the given day) 
    at the location

### Get/Set User Past Trips
POST /api/user/pastTrips
- Body (only one of uid and userObjectId is required)
    - uid (string)
        - The Unique ID to find the user for
    - userObjectId (string)
        - The user's unique object ID (using this will reduce the number of 
        queries to the database)
- Returns:
    - A detailed json object of all the trips that the user has created.

PUT /api/user/pastTrips
- Body:
    - userId (string)
        - The user's unique object ID that is the same as the _id field in the 
        User model
    - title (string)
        - The title of the trip
    - destinations (array of strings)
        - The array of destination IDs that are the same as the _id field in the
        Destination model
    - startDate (string)
        - The start date of the trip in ISO format
    - endDate (string)
        - The end date of the trip in ISO format
    - notes (string)
        - Optional notes for the trip
- Returns:
    The object representing the added trip.

PATCH /api/user/pastTrips
- Body (All optional except for userId):
    - tripId (string)
        - The user's unique object ID that is the same as the _id field in the 
        tripId model
    - title (string)
        - The title of the trip
    - destinations (array of strings)
        - The array of destination IDs that are the same as the _id field in the
        Destination model
    - startDate (string)
        - The start date of the trip in ISO format
    - endDate (string)
        - The end date of the trip in ISO format
    - notes (string)
        - Optional notes for the trip
- Returns:
    The object representing the updated trip.
