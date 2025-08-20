import { getAllDestinationInfo } from '@/controllers/dashboardController';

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
  const authHeader = request.headers.get('Authorization');
  const body = await request.json();

  try {
    const data = { hi: 'hi' };
    return new Response(JSON.stringify(data), {
      status: 201,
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
