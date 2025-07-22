# Travelog Backend

This document is to serve as a documentation for all the implemented backend
routes.

Please fill out `.example_env` and rename it to `.env` for this functionality to
work.

## All the routes
- [Current Weather](#current-weather)
- [Forecast Weather](#forecast-weather)

### Current Weather
GET /api/weather/[city]/current
- Params:
    - City
        - The location data (e.g. name/zipcode) of the location to get the
        weather for
- Returns:
    - A detail object of the current weather at the location

### Forecast Weather
GET /api/weather/[city]/forecast/[days]
- Params:
    - City
        - The location data (e.g. name/zipcode) of the location to get the
        weather for
    - Days
        - the number of days from today to get the forecast, must be between
        1 and 14 inclusive
- Returns:
    - A detail object of the forecast weather (from current to the given day) 
    at the location
