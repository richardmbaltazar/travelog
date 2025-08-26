import {
  getTrips,
  postTrips,
  patchTrip,
  deleteTrip,
} from '@/controllers/tripsController';

export async function GET(request) {
  const authHeader = request.headers.get('Authorization') || '';

  try {
    const data = await getTrips(authHeader);
    return new Response(JSON.stringify({ trips: data }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ message: err.message || 'Server error' }),
      {
        status: err.status || 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}

export async function POST(request) {
  const authHeader = request.headers.get('Authorization') || '';
  try {
    const {
      title,
      destination,
      startDate,
      endDate,
      planner = [],
      travelerIds = [],
    } = await request.json();
    const data = await postTrips(
      authHeader,
      title,
      destination,
      startDate,
      endDate,
      planner,
      travelerIds
    );
    return new Response(JSON.stringify({ trip: data }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ message: err.message || 'Server error' }),
      {
        status: err.status || 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}

export async function PATCH(request) {
  const authHeader = request.headers.get('Authorization') || '';
  try {
    const {
      tripId,
      title,
      destination,
      startDate,
      endDate,
      planner,
      travelerIds,
    } = await request.json();
    const data = await patchTrip(
      authHeader,
      tripId,
      title,
      destination,
      startDate,
      endDate,
      planner,
      travelerIds
    );
    return new Response(JSON.stringify({ trip: data }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ message: err.message || 'Server error' }),
      {
        status: err.status || 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}

export async function DELETE(request) {
  const authHeader = request.headers.get('Authorization') || '';
  const { tripId } = await request.json();
  try {
    const trip = await deleteTrip(authHeader, tripId);
    // return something on successful deletion
    return new Response(null, { status: 204 });
  } catch (err) {
    return new Response(
      JSON.stringify({ message: err.message || 'Server error' }),
      {
        status: err.status || 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}
