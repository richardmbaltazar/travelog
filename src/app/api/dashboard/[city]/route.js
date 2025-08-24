import {
  getAllDestinationInfo,
  generateTripPlan,
} from '@/controllers/dashboardController';

export async function GET(request, { params }) {
  const { city } = await params;

  try {
    const data = await getAllDestinationInfo(city);
    return new Response(JSON.stringify(data), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ message: err.message || 'Server error' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}

export async function POST(request, { params }) {
  const { city } = await params;

  try {
    const data = await generateTripPlan(city);
    return new Response(JSON.stringify(data), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
      },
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
