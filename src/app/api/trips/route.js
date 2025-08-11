import {
  getPastTrips,
  putPastTrips,
  patchPastTrip,
} from '@/controllers/pastTripsController';

export async function GET(request) {
  const authHeader = request.headers.get('Authorization');
  return await getPastTrips(authHeader);
}

export async function PUT(request) {
  const { userId, title, destination, startDate, endDate, notes } =
    await request.json();
  return await putPastTrips(
    userId,
    title,
    destination,
    startDate,
    endDate,
    notes
  );
}

export async function PATCH(request) {
  const { tripId, title, destination, startDate, endDate, notes } =
    await request.json();
  return await patchPastTrip(
    tripId,
    title,
    destination,
    startDate,
    endDate,
    notes
  );
}
